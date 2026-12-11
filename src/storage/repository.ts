import { INITIAL_ASSESSMENT_SCENARIOS } from '../data/assessments';
import { INITIAL_PRACTICE_SCENARIOS } from '../data/scenarios';
import {
  INITIAL_CONTENT_VERSIONS,
  INITIAL_LEARNER_ALIASES,
  INITIAL_REVIEW_RECORDS,
  INITIAL_SOURCES,
} from '../data/sourcesAndFixtures';
import { buildStableAssignment } from '../engine/scoring';
import type {
  AppSettings,
  AssessmentScore,
  Assignment,
  Attempt,
  ContentVersion,
  LearnerAlias,
  OfflinePackMeta,
  ReviewRecord,
  ReviewSchedule,
  SafetyChecklistState,
  Scenario,
  SourceRecord,
} from '../types/domain';

export interface AppDataSnapshot {
  scenarios: Scenario[];
  contentVersions: ContentVersion[];
  sourceRecords: SourceRecord[];
  reviewRecords: ReviewRecord[];
  learnerAliases: LearnerAlias[];
  assignments: Assignment[];
  attempts: Attempt[];
  assessmentScores: AssessmentScore[];
  reviewSchedules: ReviewSchedule[];
  offlinePack: OfflinePackMeta | null;
  offlinePublishedScenarios: Scenario[];
  settings: AppSettings;
  checklist: SafetyChecklistState;
}

export interface DataRepository {
  loadAll(): Promise<AppDataSnapshot>;
  saveAll(snapshot: AppDataSnapshot): Promise<void>;
  savePublishedOfflinePack(publishedScenarios: Scenario[]): Promise<OfflinePackMeta>;
  clearOfflinePack(): Promise<void>;
  endStudentSession(snapshot: AppDataSnapshot): Promise<AppDataSnapshot>;
  resetDemoAll(): Promise<AppDataSnapshot>;
}

const DB_NAME = 'SafeSchool5N_DemoDB';
const DB_VERSION = 1;
const STORE_NAME = 'kv_store';
const SNAPSHOT_KEY = 'app_snapshot_v1';
const OFFLINE_PACK_KEY = 'offline_published_pack_v1';
const LOCAL_STORAGE_FALLBACK_KEY = 'safeschool_5n_snapshot_v1';

export function createInitialSnapshot(): AppDataSnapshot {
  const allScenarios = [...INITIAL_PRACTICE_SCENARIOS, ...INITIAL_ASSESSMENT_SCENARIOS];
  const assignments = INITIAL_LEARNER_ALIASES.map((alias) =>
    buildStableAssignment(alias.id, alias.createdAt)
  );
  return {
    scenarios: allScenarios,
    contentVersions: [...INITIAL_CONTENT_VERSIONS],
    sourceRecords: [...INITIAL_SOURCES],
    reviewRecords: [...INITIAL_REVIEW_RECORDS],
    learnerAliases: [...INITIAL_LEARNER_ALIASES],
    assignments,
    attempts: [],
    assessmentScores: [],
    reviewSchedules: [],
    offlinePack: null,
    offlinePublishedScenarios: [],
    settings: {
      reviewThresholdScore: 75,
      activeLearnerAliasId: INITIAL_LEARNER_ALIASES[0].id,
      previewRole: 'student',
      assessmentSetsReviewed: { A: false, B: false, C: false },
      fixtureLoaded: false,
    },
    checklist: {
      checkedIds: [],
      updatedAt: '',
    },
  };
}

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không khả dụng trong môi trường này.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Không thể mở IndexedDB.'));
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Local IndexedDB repository with safe localStorage fallback.
 * Designed behind the DataRepository interface so a server-backed implementation
 * with real authentication & RBAC can replace it in a future multi-user pilot.
 */
export class LocalDemoRepository implements DataRepository {
  async loadAll(): Promise<AppDataSnapshot> {
    try {
      const stored = await idbGet<AppDataSnapshot>(SNAPSHOT_KEY);
      if (stored && Array.isArray(stored.scenarios) && stored.scenarios.length > 0) {
        return stored;
      }
    } catch {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(LOCAL_STORAGE_FALLBACK_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as AppDataSnapshot;
            if (parsed && Array.isArray(parsed.scenarios)) {
              return parsed;
            }
          }
        }
      } catch {
        // Fall through to clean initial snapshot
      }
    }
    const initial = createInitialSnapshot();
    await this.saveAll(initial);
    return initial;
  }

  async saveAll(snapshot: AppDataSnapshot): Promise<void> {
    try {
      await idbSet(SNAPSHOT_KEY, snapshot);
    } catch {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(snapshot));
      }
    }
  }

  async savePublishedOfflinePack(publishedScenarios: Scenario[]): Promise<OfflinePackMeta> {
    // Strictly filter ONLY published (never drafts, pending_review, revoked, or admin settings)
    const safePublishedOnly = publishedScenarios.filter((s) => s.status === 'published');
    const serialized = JSON.stringify(safePublishedOnly);
    const byteSize = new TextEncoder().encode(serialized).length;
    const latestReview =
      safePublishedOnly
        .map((s) => s.reviewedDate)
        .filter(Boolean)
        .sort()
        .pop() || '2026-03-18';

    const meta: OfflinePackMeta = {
      packVersion: `v1.${safePublishedOnly.reduce((sum, s) => sum + s.version, 0)}`,
      downloadedAt: new Date().toISOString(),
      lastReviewedDate: latestReview,
      byteSize,
      scenarioIds: safePublishedOnly.map((s) => s.id),
      scenarioCount: safePublishedOnly.length,
      updateMethodNote:
        'Bản demo cập nhật gói học liệu thủ công bằng nút tải lại gói hoặc nhập JSON. Không thể tự thu hồi ngay học liệu trên thiết bị đang mất mạng.',
    };

    try {
      await idbSet(OFFLINE_PACK_KEY, { meta, scenarios: safePublishedOnly });
    } catch {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(OFFLINE_PACK_KEY, JSON.stringify({ meta, scenarios: safePublishedOnly }));
      }
    }
    return meta;
  }

  async clearOfflinePack(): Promise<void> {
    try {
      await idbDelete(OFFLINE_PACK_KEY);
    } catch {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(OFFLINE_PACK_KEY);
      }
    }
  }

  /**
   * Ends a student session on a shared device:
   * - Clears active student's in-progress unsaved drafts & 60s checklist ticks
   * - Resets view to Student Home without erasing teacher's published scenario bank or locked submitted records
   */
  async endStudentSession(snapshot: AppDataSnapshot): Promise<AppDataSnapshot> {
    const activeId = snapshot.settings.activeLearnerAliasId;
    const cleanedAttempts = snapshot.attempts.filter(
      (a) => !(a.learnerAliasId === activeId && a.status === 'in_progress')
    );
    const next: AppDataSnapshot = {
      ...snapshot,
      attempts: cleanedAttempts,
      checklist: { checkedIds: [], updatedAt: '' },
      settings: {
        ...snapshot.settings,
        previewRole: 'student',
      },
    };
    await this.saveAll(next);
    return next;
  }

  async resetDemoAll(): Promise<AppDataSnapshot> {
    await this.clearOfflinePack();
    const initial = createInitialSnapshot();
    await this.saveAll(initial);
    return initial;
  }
}

export const demoRepository = new LocalDemoRepository();
