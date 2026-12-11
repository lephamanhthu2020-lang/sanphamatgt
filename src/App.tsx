import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Database,
  FileEdit,
  FolderKanban,
  Home,
  LogOut,
  Map as MapIcon,
  Menu,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { AssessmentSessionView } from './components/AssessmentSessionView';
import { ClassroomPresentationModal } from './components/ClassroomPresentationModal';
import { CompetencyPassportView } from './components/CompetencyPassportView';
import { FiveNLessonView } from './components/FiveNLessonView';
import { Printable5NSheetModal } from './components/Printable5NSheetModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RouteMapView } from './components/RouteMapView';
import { SafetyChecklist60sView } from './components/SafetyChecklist60sView';
import { StudentHomeView } from './components/StudentHomeView';
import { TeacherAssignmentsView } from './components/teacher/TeacherAssignmentsView';
import { TeacherDataSettingsView } from './components/teacher/TeacherDataSettingsView';
import { TeacherGradingView } from './components/teacher/TeacherGradingView';
import { TeacherModerationView } from './components/teacher/TeacherModerationView';
import { TeacherReportsView } from './components/teacher/TeacherReportsView';
import { TeacherScenarioBank } from './components/teacher/TeacherScenarioBank';
import { TeacherSourcesView } from './components/teacher/TeacherSourcesView';
import { buildLabeledTestFixture } from './data/sourcesAndFixtures';
import { buildStableAssignment } from './engine/scoring';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  createInitialSnapshot,
  demoRepository,
  type AppDataSnapshot,
} from './storage/repository';
import type {
  AssessmentScore,
  AssessmentSetId,
  Attempt,
  ContentStatus,
  ReviewSchedule,
  SafetyChecklistState,
  Scenario,
} from './types/domain';

type StudentTab = 'home' | 'map' | 'challenge' | 'assessment' | 'passport' | 'checklist';
type TeacherTab =
  | 'bank'
  | 'moderation'
  | 'assignments'
  | 'grading'
  | 'reports'
  | 'sources'
  | 'settings';

export default function App() {
  const [data, setData] = useState<AppDataSnapshot | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [studentTab, setStudentTab] = useState<StudentTab>('home');
  const [teacherTab, setTeacherTab] = useState<TeacherTab>('bank');
  const [activeLessonScenarioId, setActiveLessonScenarioId] = useState<string>('sc_th01');
  const [activeLessonMode, setActiveLessonMode] = useState<'practice' | 'review'>('practice');
  const [selectedModerationId, setSelectedModerationId] = useState<string | null>('sc_th12');
  const [presentationScenario, setPresentationScenario] = useState<Scenario | null>(null);
  const [printScenario, setPrintScenario] = useState<Scenario | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isOnline = useOnlineStatus();

  useEffect(() => {
    let cancelled = false;
    demoRepository
      .loadAll()
      .then((loaded) => {
        if (!cancelled) setData(loaded);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Không đọc được bộ nhớ cục bộ. Đang khởi chạy với dữ liệu khởi tạo sạch.');
          setData(createInitialSnapshot());
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const commitData = (updater: (prev: AppDataSnapshot) => AppDataSnapshot) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      void demoRepository.saveAll(next);
      return next;
    });
  };

  const publishedPracticeScenarios = useMemo(
    () =>
      (data?.scenarios || []).filter(
        (s) => s.pool === 'practice' && s.status === 'published'
      ),
    [data?.scenarios]
  );

  const allPublishedScenarios = useMemo(
    () => (data?.scenarios || []).filter((s) => s.status === 'published'),
    [data?.scenarios]
  );

  const assessmentScenarios = useMemo(
    () => (data?.scenarios || []).filter((s) => s.pool !== 'practice'),
    [data?.scenarios]
  );

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-6">
        <div className="text-center space-y-2">
          <div className="text-lg font-bold text-[#102A43]">Đang tải 5N SafeSchool AI…</div>
          <p className="text-sm text-slate-600">Khởi tạo dữ liệu học tập cục bộ trên trình duyệt.</p>
        </div>
      </div>
    );
  }

  const role = data.settings.previewRole;
  const activeLearnerId = data.settings.activeLearnerAliasId;
  const activeAssignment =
    data.assignments.find((a) => a.learnerAliasId === activeLearnerId) ||
    buildStableAssignment(activeLearnerId);

  const activeLessonScenario =
    publishedPracticeScenarios.find((s) => s.id === activeLessonScenarioId) ||
    publishedPracticeScenarios[0] ||
    data.scenarios[0];

  const handleTogglePreviewRole = () => {
    setMobileNavOpen(false);
    commitData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        previewRole: prev.settings.previewRole === 'student' ? 'teacher' : 'student',
      },
    }));
  };

  const handleSelectLearner = (aliasId: string) => {
    commitData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        activeLearnerAliasId: aliasId,
      },
    }));
  };

  const handleStartScenario = (scenarioId: string, mode: 'practice' | 'review' = 'practice') => {
    setActiveLessonScenarioId(scenarioId);
    setActiveLessonMode(mode);
    setStudentTab('challenge');
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveAttempt = (attempt: Attempt, initialScore?: AssessmentScore) => {
    commitData((prev) => {
      const hasAtt = prev.attempts.some((a) => a.id === attempt.id);
      const nextAttempts = hasAtt
        ? prev.attempts.map((a) => (a.id === attempt.id ? attempt : a))
        : [...prev.attempts, attempt];

      let nextScores = prev.assessmentScores;
      if (initialScore) {
        const hasSc = prev.assessmentScores.some((s) => s.id === initialScore.id);
        nextScores = hasSc
          ? prev.assessmentScores.map((s) => (s.id === initialScore.id ? initialScore : s))
          : [...prev.assessmentScores, initialScore];
      }

      return {
        ...prev,
        attempts: nextAttempts,
        assessmentScores: nextScores,
      };
    });
  };

  const handleSubmitAssessmentBatch = (
    newAttempts: Attempt[],
    newScores: AssessmentScore[]
  ) => {
    commitData((prev) => ({
      ...prev,
      attempts: [...prev.attempts, ...newAttempts],
      assessmentScores: [...prev.assessmentScores, ...newScores],
    }));
  };

  const handleSaveScenarioEdit = (
    updated: Scenario,
    summaryNote: string,
    asNewDraftVersion: boolean
  ) => {
    const now = new Date().toISOString();
    commitData((prev) => {
      const nextScenario: Scenario = asNewDraftVersion
        ? {
            ...updated,
            version: updated.version + 1,
            status: 'draft',
            approverName: '',
            demoStatusNote:
              'Phiên bản nháp mới tạo từ chỉnh sửa bài đã phát hành — cần kiểm duyệt lại trước khi phát hành.',
          }
        : updated;

      return {
        ...prev,
        scenarios: prev.scenarios.map((s) => (s.id === nextScenario.id ? nextScenario : s)),
        contentVersions: [
          ...prev.contentVersions,
          {
            id: `ver_${nextScenario.id}_v${nextScenario.version}_${Date.now()}`,
            scenarioId: nextScenario.id,
            version: nextScenario.version,
            status: nextScenario.status,
            editedBy: nextScenario.verifierName || 'Giáo viên biên soạn (Demo)',
            editedAt: now,
            summary: summaryNote,
            snapshotTitle: nextScenario.title,
          },
        ],
      };
    });
  };

  const handleTransitionStatus = (
    scenarioId: string,
    nextStatus: ContentStatus,
    reviewerName: string,
    note: string
  ) => {
    const now = new Date().toISOString();
    commitData((prev) => {
      const target = prev.scenarios.find((s) => s.id === scenarioId);
      if (!target) return prev;
      const updated: Scenario = {
        ...target,
        status: nextStatus,
        demoStatusNote:
          nextStatus === 'approved' || nextStatus === 'published'
            ? 'Trạng thái quy trình minh họa trong bản demo cục bộ.'
            : target.demoStatusNote,
      };
      return {
        ...prev,
        scenarios: prev.scenarios.map((s) => (s.id === scenarioId ? updated : s)),
        reviewRecords: [
          ...prev.reviewRecords,
          {
            id: `rev_${scenarioId}_${Date.now()}`,
            scenarioId,
            version: updated.version,
            reviewerName,
            action:
              nextStatus === 'published'
                ? 'publish'
                : nextStatus === 'approved'
                  ? 'approve'
                  : nextStatus === 'pending_review'
                    ? 'submit_review'
                    : 'create_draft',
            note,
            timestamp: now,
          },
        ],
      };
    });
  };

  const handleRevokeScenario = (scenarioId: string, reason: string) => {
    const now = new Date().toISOString();
    commitData((prev) => {
      const target = prev.scenarios.find((s) => s.id === scenarioId);
      if (!target) return prev;
      const updated: Scenario = {
        ...target,
        status: 'revoked',
        revocationReason: reason,
      };
      return {
        ...prev,
        scenarios: prev.scenarios.map((s) => (s.id === scenarioId ? updated : s)),
        contentVersions: [
          ...prev.contentVersions,
          {
            id: `ver_${scenarioId}_revoke_${Date.now()}`,
            scenarioId,
            version: target.version,
            status: 'revoked',
            editedBy: 'Giáo viên kiểm duyệt (Demo)',
            editedAt: now,
            summary: 'Thu hồi học liệu khỏi cổng học sinh.',
            revocationReason: reason,
            snapshotTitle: target.title,
          },
        ],
        reviewRecords: [
          ...prev.reviewRecords,
          {
            id: `rev_${scenarioId}_revoke_${Date.now()}`,
            scenarioId,
            version: target.version,
            reviewerName: 'Giáo viên kiểm duyệt (Demo)',
            action: 'revoke',
            note: reason,
            timestamp: now,
          },
        ],
      };
    });
  };

  const handleImportDraftScenario = (scenario: Scenario) => {
    const now = new Date().toISOString();
    commitData((prev) => ({
      ...prev,
      scenarios: [...prev.scenarios, scenario],
      contentVersions: [
        ...prev.contentVersions,
        {
          id: `ver_${scenario.id}_import_${Date.now()}`,
          scenarioId: scenario.id,
          version: 1,
          status: 'draft',
          editedBy: 'Nhập thủ công từ JSON (Demo)',
          editedAt: now,
          summary: 'Nhập bản nháp JSON mới (đã kiểm tra an toàn schema & bỏ qua tự phát hành).',
          snapshotTitle: scenario.title,
        },
      ],
    }));
  };

  const handleAddLearnerAlias = (aliasCode: string, gradeLabel: string) => {
    const now = new Date().toISOString();
    commitData((prev) => ({
      ...prev,
      learnerAliases: [
        ...prev.learnerAliases,
        { id: aliasCode, aliasCode, gradeLabel, createdAt: now },
      ],
      assignments: [...prev.assignments, buildStableAssignment(aliasCode, now)],
    }));
  };

  const handleUpdateThreshold = (threshold: number) => {
    commitData((prev) => ({
      ...prev,
      settings: { ...prev.settings, reviewThresholdScore: threshold },
    }));
  };

  const handleToggleSetReviewed = (setId: AssessmentSetId) => {
    commitData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        assessmentSetsReviewed: {
          ...prev.settings.assessmentSetsReviewed,
          [setId]: !prev.settings.assessmentSetsReviewed[setId],
        },
      },
    }));
  };

  const handleAssignCustomReview = (
    learnerAliasId: string,
    scenarioId: string,
    note: string
  ) => {
    const schedule: ReviewSchedule = {
      id: `custom_rev_${learnerAliasId}_${scenarioId}_${Date.now()}`,
      learnerAliasId,
      scenarioId,
      reasonRule: 'Bài ôn do giáo viên chỉ định trực tiếp.',
      teacherOverrideNote: note,
      status: 'pending',
      assignedAt: new Date().toISOString(),
    };
    commitData((prev) => ({
      ...prev,
      reviewSchedules: [...prev.reviewSchedules, schedule],
    }));
  };

  const handleUpdateScore = (updated: AssessmentScore) => {
    commitData((prev) => ({
      ...prev,
      assessmentScores: prev.assessmentScores.map((s) =>
        s.id === updated.id ? updated : s
      ),
    }));
  };

  const handleLoadFixture = () => {
    const fx = buildLabeledTestFixture();
    commitData((prev) => {
      const nonFxAttempts = prev.attempts.filter((a) => !a.isDemoFixture);
      const nonFxScores = prev.assessmentScores.filter((s) => !s.isDemoFixture);
      return {
        ...prev,
        attempts: [...nonFxAttempts, ...fx.attempts],
        assessmentScores: [...nonFxScores, ...fx.scores],
        settings: { ...prev.settings, fixtureLoaded: true },
      };
    });
  };

  const handleClearFixture = () => {
    commitData((prev) => ({
      ...prev,
      attempts: prev.attempts.filter((a) => !a.isDemoFixture),
      assessmentScores: prev.assessmentScores.filter((s) => !s.isDemoFixture),
      settings: { ...prev.settings, fixtureLoaded: false },
    }));
  };

  const handleDownloadOfflinePack = async () => {
    const meta = await demoRepository.savePublishedOfflinePack(allPublishedScenarios);
    commitData((prev) => ({
      ...prev,
      offlinePack: meta,
      offlinePublishedScenarios: allPublishedScenarios,
    }));
  };

  const handleClearOfflinePack = async () => {
    await demoRepository.clearOfflinePack();
    commitData((prev) => ({
      ...prev,
      offlinePack: null,
      offlinePublishedScenarios: [],
    }));
  };

  const handleEndStudentSession = async () => {
    const cleaned = await demoRepository.endStudentSession(data);
    setData(cleaned);
    setStudentTab('home');
  };

  const handleResetDemoAll = async () => {
    const fresh = await demoRepository.resetDemoAll();
    setData(fresh);
    setStudentTab('home');
    setTeacherTab('bank');
  };

  const handleUpdateChecklist = (next: SafetyChecklistState) => {
    commitData((prev) => ({ ...prev, checklist: next }));
  };

  const studentNavItems: { id: StudentTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Trang chủ', icon: <Home className="w-4 h-4" /> },
    { id: 'map', label: 'Bản đồ đường quen', icon: <MapIcon className="w-4 h-4" /> },
    { id: 'challenge', label: 'Thử thách 5N', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'passport', label: 'Hộ chiếu năng lực', icon: <Award className="w-4 h-4" /> },
    { id: 'checklist', label: '60 giây an toàn', icon: <CheckSquare className="w-4 h-4" /> },
  ];

  const teacherNavItems: { id: TeacherTab; label: string; icon: React.ReactNode }[] = [
    { id: 'bank', label: 'Ngân hàng tình huống', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'moderation', label: 'Biên soạn và kiểm duyệt', icon: <FileEdit className="w-4 h-4" /> },
    { id: 'assignments', label: 'Giao bài và lịch đo', icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'grading', label: 'Chấm bài', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'reports', label: 'Báo cáo', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'sources', label: 'Nguồn và phiên bản', icon: <BookMarked className="w-4 h-4" /> },
    { id: 'settings', label: 'Dữ liệu và cài đặt', icon: <Database className="w-4 h-4" /> },
  ];

  const pendingGradingCount = data.assessmentScores.filter((s) =>
    Object.values(s.cells).some((c) => c.kind === 'pending')
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#102A43]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              if (role === 'student') setStudentTab('home');
              else setTeacherTab('bank');
            }}
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#102A43] whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <svg
              viewBox="0 0 36 36"
              className="w-8 h-8 shrink-0"
              aria-hidden="true"
            >
              <rect width="36" height="36" rx="8" fill="#102A43" />
              <path
                d="M18 5 L30 9.5 V18.5 C30 25.5 24.8 30.2 18 32.5 C11.2 30.2 6 25.5 6 18.5 V9.5 Z"
                fill="#16835C"
                stroke="#F5B942"
                strokeWidth="1.8"
              />
              <text
                x="18"
                y="22.5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="Arial, sans-serif"
                fontWeight="700"
                fontSize="12"
              >
                5N
              </text>
            </svg>
            <span>5N SafeSchool AI</span>
          </button>

          {/* Zone 2: Concise single-line navigation links (Desktop) */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {role === 'student' ? (
              studentNavItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStudentTab(item.id)}
                  className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                    studentTab === item.id ||
                    (item.id === 'challenge' && studentTab === 'assessment')
                      ? 'border-[#16835C] text-[#102A43] font-semibold'
                      : 'border-transparent hover:text-[#102A43]'
                  }`}
                >
                  {item.label}
                </button>
              ))
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setTeacherTab('bank')}
                  className={`py-2 border-b-2 whitespace-nowrap shrink-0 min-h-[44px] ${
                    teacherTab === 'bank'
                      ? 'border-[#16835C] text-[#102A43] font-semibold'
                      : 'border-transparent hover:text-[#102A43]'
                  }`}
                >
                  Ngân hàng
                </button>
                <button
                  type="button"
                  onClick={() => setTeacherTab('moderation')}
                  className={`py-2 border-b-2 whitespace-nowrap shrink-0 min-h-[44px] ${
                    teacherTab === 'moderation'
                      ? 'border-[#16835C] text-[#102A43] font-semibold'
                      : 'border-transparent hover:text-[#102A43]'
                  }`}
                >
                  Kiểm duyệt
                </button>
                <button
                  type="button"
                  onClick={() => setTeacherTab('grading')}
                  className={`py-2 border-b-2 whitespace-nowrap shrink-0 min-h-[44px] ${
                    teacherTab === 'grading'
                      ? 'border-[#16835C] text-[#102A43] font-semibold'
                      : 'border-transparent hover:text-[#102A43]'
                  }`}
                >
                  Chấm bài ({pendingGradingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setTeacherTab('reports')}
                  className={`py-2 border-b-2 whitespace-nowrap shrink-0 min-h-[44px] ${
                    teacherTab === 'reports'
                      ? 'border-[#16835C] text-[#102A43] font-semibold'
                      : 'border-transparent hover:text-[#102A43]'
                  }`}
                >
                  Báo cáo
                </button>
              </>
            )}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTogglePreviewRole}
              className="rounded-lg bg-[#102A43] text-white px-3.5 py-2 text-xs sm:text-sm font-semibold hover:bg-[#1a3d5f] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              {role === 'student' ? 'Chuyển góc nhìn Giáo viên' : 'Về góc nhìn Học sinh'}
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-[#102A43] min-h-[44px] min-w-[44px]"
              aria-label={mobileNavOpen ? 'Đóng trình đơn' : 'Mở trình đơn điều hướng'}
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation (zero horizontal overflow at 360px) */}
        {mobileNavOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {role === 'student'
              ? studentNavItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setStudentTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium min-h-[44px] ${
                      studentTab === item.id
                        ? 'bg-[#102A43] text-white'
                        : 'text-[#102A43] hover:bg-slate-100'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))
              : teacherNavItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTeacherTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium min-h-[44px] ${
                      teacherTab === item.id
                        ? 'bg-[#102A43] text-white'
                        : 'text-[#102A43] hover:bg-slate-100'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
          </div>
        )}
      </header>

      {/* Honest Offline Banner (only shown when genuinely offline) */}
      {!isOnline && (
        <div
          role="status"
          className="no-print bg-amber-100 border-b border-amber-300 px-4 py-2 text-sm text-amber-950"
        >
          <div className="max-w-7xl mx-auto flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Đang ngoại tuyến (Offline):</strong> Ứng dụng đang chạy bằng giao diện và gói dữ liệu lưu cục bộ trên trình duyệt. Không có đồng bộ máy chủ.
            </span>
          </div>
        </div>
      )}

      {/* Workspace Utility Strip: Demo Notice + Learner Alias Selector + End Session (Below header, not sticky) */}
      <div className="no-print bg-slate-100/90 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="text-slate-700">
            <strong className="text-[#102A43]">Bản thử nghiệm – dữ liệu minh họa</strong>
            <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
            <span>
              Nút đổi vai trò chỉ để trải nghiệm giao diện, không phải đăng nhập hay phân quyền bảo mật.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#16835C] shrink-0" aria-hidden="true" />
              <label htmlFor="active-alias-select" className="text-slate-600 whitespace-nowrap">
                Mã học sinh:
              </label>
              <select
                id="active-alias-select"
                value={activeLearnerId}
                onChange={(e) => handleSelectLearner(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono-tabular font-semibold text-[#102A43] min-h-[40px]"
              >
                {data.learnerAliases.map((alias) => (
                  <option key={alias.id} value={alias.id}>
                    {alias.aliasCode}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleEndStudentSession}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#102A43] hover:bg-slate-50 min-h-[40px] whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kết thúc phiên</span>
            </button>

            <PWAInstallButton compact />
          </div>
        </div>
      </div>

      {loadError && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {loadError}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {role === 'student' ? (
          <>
            {studentTab === 'home' && (
              <StudentHomeView
                activeLearnerAliasId={activeLearnerId}
                publishedPracticeCount={publishedPracticeScenarios.length}
                learnerAttempts={data.attempts.filter((a) => a.learnerAliasId === activeLearnerId)}
                onGoToMap={() => setStudentTab('map')}
                onStartQuickLesson={() => {
                  const inProg = data.attempts.find(
                    (a) =>
                      a.learnerAliasId === activeLearnerId &&
                      a.mode !== 'assessment' &&
                      a.status === 'in_progress'
                  );
                  handleStartScenario(inProg?.scenarioId || 'sc_th01', 'practice');
                }}
                onGoToPassport={() => setStudentTab('passport')}
                onGoToAssessment={() => setStudentTab('assessment')}
                onGoToChecklist={() => setStudentTab('checklist')}
              />
            )}

            {studentTab === 'map' && (
              <RouteMapView
                scenarios={data.scenarios}
                attempts={data.attempts}
                activeLearnerAliasId={activeLearnerId}
                onStartScenario={handleStartScenario}
              />
            )}

            {studentTab === 'challenge' && activeLessonScenario && (
              <FiveNLessonView
                scenario={activeLessonScenario}
                learnerAliasId={activeLearnerId}
                existingAttempts={data.attempts}
                mode={activeLessonMode}
                onSaveAttempt={handleSaveAttempt}
                onExitToMap={() => setStudentTab('map')}
                onOpenPassport={() => setStudentTab('passport')}
                onStartRecommendedScenario={(id) => handleStartScenario(id, 'review')}
                publishedPracticeScenarios={publishedPracticeScenarios}
              />
            )}

            {studentTab === 'assessment' && (
              <AssessmentSessionView
                learnerAliasId={activeLearnerId}
                assignment={activeAssignment}
                assessmentScenarios={assessmentScenarios}
                existingAttempts={data.attempts}
                onSubmitAssessmentBatch={handleSubmitAssessmentBatch}
                onOpenPassport={() => setStudentTab('passport')}
              />
            )}

            {studentTab === 'passport' && (
              <CompetencyPassportView
                learnerAliasId={activeLearnerId}
                assignment={activeAssignment}
                scenarios={data.scenarios}
                attempts={data.attempts}
                scores={data.assessmentScores}
                customReviewSchedules={data.reviewSchedules}
                reviewThreshold={data.settings.reviewThresholdScore}
                onStartScenario={handleStartScenario}
                onOpenAssessment={() => setStudentTab('assessment')}
              />
            )}

            {studentTab === 'checklist' && (
              <SafetyChecklist60sView
                checklist={data.checklist}
                onUpdateChecklist={handleUpdateChecklist}
              />
            )}
          </>
        ) : (
          /* Teacher Desktop Sidebar + Spacious Workspace */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="no-print hidden lg:block lg:col-span-3 rounded-xl border border-slate-200 bg-white p-3 space-y-1 sticky top-20">
              <div className="px-3 py-2 text-xs font-semibold text-slate-500">
                Khu vực giáo viên (Demo cục bộ)
              </div>
              {teacherNavItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTeacherTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                    teacherTab === item.id
                      ? 'bg-[#102A43] text-white font-semibold'
                      : 'text-[#102A43] hover:bg-slate-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'grading' && pendingGradingCount > 0 && (
                    <span
                      className={`text-xs font-mono-tabular ${
                        teacherTab === item.id ? 'text-[#F5B942]' : 'text-amber-700'
                      }`}
                    >
                      {pendingGradingCount}
                    </span>
                  )}
                </button>
              ))}
            </aside>

            <div className="lg:col-span-9 min-w-0">
              {teacherTab === 'bank' && (
                <TeacherScenarioBank
                  scenarios={data.scenarios}
                  onEditScenario={(id) => {
                    setSelectedModerationId(id);
                    setTeacherTab('moderation');
                  }}
                  onRevokeScenario={handleRevokeScenario}
                  onOpenPresentation={(sc) => setPresentationScenario(sc)}
                  onOpenPrintSheet={(sc) => setPrintScenario(sc)}
                />
              )}

              {teacherTab === 'moderation' && (
                <TeacherModerationView
                  scenarios={data.scenarios}
                  selectedScenarioId={selectedModerationId}
                  onSelectScenarioId={setSelectedModerationId}
                  onSaveScenarioEdit={handleSaveScenarioEdit}
                  onTransitionStatus={handleTransitionStatus}
                  onImportDraftScenario={handleImportDraftScenario}
                />
              )}

              {teacherTab === 'assignments' && (
                <TeacherAssignmentsView
                  learnerAliases={data.learnerAliases}
                  assignments={data.assignments}
                  publishedPracticeScenarios={publishedPracticeScenarios}
                  reviewSchedules={data.reviewSchedules}
                  settings={data.settings}
                  onAddLearnerAlias={handleAddLearnerAlias}
                  onUpdateThreshold={handleUpdateThreshold}
                  onToggleSetReviewed={handleToggleSetReviewed}
                  onAssignCustomReview={handleAssignCustomReview}
                />
              )}

              {teacherTab === 'grading' && (
                <TeacherGradingView
                  attempts={data.attempts}
                  scores={data.assessmentScores}
                  scenarios={data.scenarios}
                  onUpdateScore={handleUpdateScore}
                />
              )}

              {teacherTab === 'reports' && (
                <TeacherReportsView
                  learnerAliases={data.learnerAliases}
                  scenarios={data.scenarios}
                  attempts={data.attempts}
                  scores={data.assessmentScores}
                  contentVersions={data.contentVersions}
                  reviewThreshold={data.settings.reviewThresholdScore}
                  fixtureLoaded={data.settings.fixtureLoaded}
                  onLoadFixture={handleLoadFixture}
                  onClearFixture={handleClearFixture}
                />
              )}

              {teacherTab === 'sources' && (
                <TeacherSourcesView
                  sourceRecords={data.sourceRecords}
                  contentVersions={data.contentVersions}
                  reviewRecords={data.reviewRecords}
                />
              )}

              {teacherTab === 'settings' && (
                <TeacherDataSettingsView
                  publishedScenarios={allPublishedScenarios}
                  offlinePack={data.offlinePack}
                  activeLearnerAliasId={activeLearnerId}
                  onDownloadOfflinePack={handleDownloadOfflinePack}
                  onClearOfflinePack={handleClearOfflinePack}
                  onEndStudentSession={handleEndStudentSession}
                  onResetDemoAll={handleResetDemoAll}
                />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-slate-600">
          <div>
            <strong className="text-[#102A43]">5N SafeSchool AI</strong> · Đường quen – Không chủ quan · Tác giả: Lê Xuân Dương (Trường THCS Phùng Chí Kiên, xã Hùng Châu, tỉnh Nghệ An).
          </div>
          <div className="text-xs text-slate-500">
            Bản thử nghiệm cục bộ – dữ liệu minh họa · Không thay thế phê duyệt hay chứng nhận thí điểm.
          </div>
        </div>
      </footer>

      {/* Classroom Presentation Mode Modal */}
      {presentationScenario && (
        <ClassroomPresentationModal
          scenario={presentationScenario}
          onClose={() => setPresentationScenario(null)}
        />
      )}

      {/* Printable 5N Paper Sheet Modal */}
      {printScenario && (
        <Printable5NSheetModal
          scenario={printScenario}
          onClose={() => setPrintScenario(null)}
        />
      )}
    </div>
  );
}
