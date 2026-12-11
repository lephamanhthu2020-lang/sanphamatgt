import type {
  AssessmentScore,
  AssessmentSetId,
  AssessmentTimepoint,
  Assignment,
  Attempt,
  CellScoreState,
  CompetencyKey,
  ReviewSchedule,
  RubricScoreValue,
  Scenario,
} from '../types/domain';

export const COMPETENCY_ORDER: CompetencyKey[] = ['nhanDien', 'duDoan', 'luaChon', 'giaiThich'];
export const ASSESSMENT_SCENARIO_COUNT = 6;
export const ASSESSMENT_CELL_COUNT = ASSESSMENT_SCENARIO_COUNT * COMPETENCY_ORDER.length; // 24
export const ASSESSMENT_MAX_POINTS = ASSESSMENT_CELL_COUNT * 2; // 48

/**
 * Auto-score closed items strictly by approved option IDs (never by letter position A/B/C/D).
 * Free-text explanation (giaiThich) is ALWAYS queued as 'pending' for teacher grading—
 * never auto-graded by AI or keyword matching.
 */
export function buildInitialScoreForAttempt(
  attempt: Attempt,
  scenario: Scenario,
  nowIso: string = new Date().toISOString()
): AssessmentScore {
  if (attempt.status === 'missing_error') {
    const missingReason = attempt.missingReason || 'Thiếu dữ liệu do vắng mặt hoặc lỗi tải';
    return {
      id: `score_${attempt.id}`,
      attemptId: attempt.id,
      learnerAliasId: attempt.learnerAliasId,
      scenarioId: scenario.id,
      scenarioCode: scenario.code,
      contentVersion: attempt.contentVersion,
      mode: attempt.mode,
      assessmentTimepoint: attempt.assessmentTimepoint,
      assessmentSetId: attempt.assessmentSetId,
      cells: {
        nhanDien: { kind: 'missing', reason: missingReason },
        duDoan: { kind: 'missing', reason: missingReason },
        luaChon: { kind: 'missing', reason: missingReason },
        giaiThich: { kind: 'missing', reason: missingReason },
      },
      flaggedForSecondGrading: false,
      updatedAt: nowIso,
      isDemoFixture: attempt.isDemoFixture,
    };
  }

  const keyHazards = scenario.n2Cues.filter((c) => c.isKeyHazard).map((c) => c.id);
  const selectedCues = attempt.answers.n2SelectedCueIds || [];
  const matchedKeyHazards = keyHazards.filter((id) => selectedCues.includes(id)).length;
  const blindSpots = scenario.diagramZones
    .filter((z) => z.zoneType === 'blind_spot')
    .map((z) => z.id);
  const markedBlindSpot = blindSpots.some((id) =>
    (attempt.answers.n1SelectedZoneIds || []).includes(id)
  );

  let nhanDienScore: RubricScoreValue = 0;
  if (keyHazards.length > 0 && matchedKeyHazards === keyHazards.length && markedBlindSpot) {
    nhanDienScore = 2;
  } else if (matchedKeyHazards >= 1 || markedBlindSpot) {
    nhanDienScore = 1;
  }

  let duDoanScore: RubricScoreValue = 0;
  const predId = attempt.answers.n3PredictionOptionId;
  if (predId) {
    if (predId === scenario.n3CorrectPredictionId) {
      duDoanScore = 2;
    } else {
      const chosenPred = scenario.n3PredictionOptions.find((o) => o.id === predId);
      duDoanScore = chosenPred?.safetyLevel === 'partial' ? 1 : 0;
    }
  }

  let luaChonScore: RubricScoreValue = 0;
  const actionId = attempt.answers.n3ActionOptionId;
  if (actionId) {
    if (actionId === scenario.n3CorrectActionId) {
      luaChonScore = 2;
    } else {
      const chosenAction = scenario.n3ActionOptions.find((o) => o.id === actionId);
      luaChonScore = chosenAction?.safetyLevel === 'partial' ? 1 : 0;
    }
  }

  // Open-ended explanation: valid blank on submitted assessment -> 0 per published rule;
  // non-empty explanation -> pending teacher grading (never auto-graded by keywords/AI)
  const explanationText = (attempt.answers.n4OwnWordsReflection || '').trim();
  let giaiThichCell: CellScoreState;
  if (!explanationText && attempt.mode === 'assessment' && attempt.status === 'submitted') {
    giaiThichCell = {
      kind: 'scored',
      value: 0,
      source: 'auto',
      reason: 'Bỏ trống hợp lệ khi đã được trình bày và nộp bài (quy tắc công bố)',
      updatedAt: nowIso,
    };
  } else if (!explanationText && attempt.mode !== 'assessment') {
    giaiThichCell = {
      kind: 'pending',
      reason: 'Học sinh chưa nhập phần diễn đạt bằng lời của mình',
    };
  } else {
    giaiThichCell = {
      kind: 'pending',
      reason: 'Chờ giáo viên chấm theo rubric 0–1–2 (không tự chấm bằng AI/từ khóa)',
    };
  }

  return {
    id: `score_${attempt.id}`,
    attemptId: attempt.id,
    learnerAliasId: attempt.learnerAliasId,
    scenarioId: scenario.id,
    scenarioCode: scenario.code,
    contentVersion: attempt.contentVersion,
    mode: attempt.mode,
    assessmentTimepoint: attempt.assessmentTimepoint,
    assessmentSetId: attempt.assessmentSetId,
    cells: {
      nhanDien: {
        kind: 'scored',
        value: nhanDienScore,
        source: 'auto',
        reason: 'Chấm tự động câu đóng theo ID dấu hiệu nguy cơ đã duyệt',
        updatedAt: nowIso,
      },
      duDoan: {
        kind: 'scored',
        value: duDoanScore,
        source: 'auto',
        reason: 'Chấm tự động câu đóng theo ID dự đoán đã duyệt',
        updatedAt: nowIso,
      },
      luaChon: {
        kind: 'scored',
        value: luaChonScore,
        source: 'auto',
        reason: 'Chấm tự động câu đóng theo ID phương án xử lý đã duyệt',
        updatedAt: nowIso,
      },
      giaiThich: giaiThichCell,
    },
    flaggedForSecondGrading: false,
    updatedAt: nowIso,
    isDemoFixture: attempt.isDemoFixture,
  };
}

export interface AssessmentCalculation {
  learnerAliasId: string;
  timepoint: AssessmentTimepoint;
  setId?: AssessmentSetId;
  totalPoints: number | null;
  scaledScore100: number | null; // S = total / 48 * 100 ONLY when all 24 cells are valid
  validCellCount: number;
  missingCellCount: number;
  pendingCellCount: number;
  level2Count: number;
  level2RatePercent: number | null; // null => "Chưa đủ dữ liệu" when validCellCount === 0
  hasZeroChoice: boolean;
  needsReview: boolean;
  statusMessage: string;
  competencyTotals: Record<CompetencyKey, { sum: number; validCount: number; maxPossible: number }>;
}

/**
 * Enforces mandatory §11 scoring rules:
 * - 6 scenarios x 4 competencies = 24 cells, max 48 points.
 * - S = total / 48 * 100 ONLY when validCellCount === 24 (no missing, no pending).
 * - Missing / error / ungraded cells are NOT converted to 0 and do NOT shrink denominator.
 * - Level-2 rate = level2Count / validCellCount * 100; null if validCellCount === 0.
 */
export function computeAssessmentSummary(
  learnerAliasId: string,
  timepoint: AssessmentTimepoint,
  scoresForTimepoint: AssessmentScore[],
  reviewThreshold: number = 75
): AssessmentCalculation {
  const competencyTotals: Record<
    CompetencyKey,
    { sum: number; validCount: number; maxPossible: number }
  > = {
    nhanDien: { sum: 0, validCount: 0, maxPossible: ASSESSMENT_SCENARIO_COUNT * 2 },
    duDoan: { sum: 0, validCount: 0, maxPossible: ASSESSMENT_SCENARIO_COUNT * 2 },
    luaChon: { sum: 0, validCount: 0, maxPossible: ASSESSMENT_SCENARIO_COUNT * 2 },
    giaiThich: { sum: 0, validCount: 0, maxPossible: ASSESSMENT_SCENARIO_COUNT * 2 },
  };

  let sumPoints = 0;
  let validCellCount = 0;
  let missingCellCount = 0;
  let pendingCellCount = 0;
  let level2Count = 0;
  let hasZeroChoice = false;

  // Deduplicate by scenarioId, preserving first submitted record (never overwritten by retries)
  const uniqueByScenario = new Map<string, AssessmentScore>();
  for (const sc of scoresForTimepoint) {
    if (!uniqueByScenario.has(sc.scenarioId)) {
      uniqueByScenario.set(sc.scenarioId, sc);
    }
  }

  const scenarioScores = Array.from(uniqueByScenario.values()).slice(0, ASSESSMENT_SCENARIO_COUNT);
  const missingScenarios = Math.max(0, ASSESSMENT_SCENARIO_COUNT - scenarioScores.length);
  missingCellCount += missingScenarios * COMPETENCY_ORDER.length;

  for (const sc of scenarioScores) {
    for (const comp of COMPETENCY_ORDER) {
      const cell = sc.cells[comp];
      if (!cell || cell.kind === 'missing') {
        missingCellCount += 1;
      } else if (cell.kind === 'pending') {
        pendingCellCount += 1;
      } else if (cell.kind === 'scored') {
        validCellCount += 1;
        sumPoints += cell.value;
        competencyTotals[comp].sum += cell.value;
        competencyTotals[comp].validCount += 1;
        if (cell.value === 2) {
          level2Count += 1;
        }
        if (comp === 'luaChon' && cell.value === 0) {
          hasZeroChoice = true;
        }
      }
    }
  }

  const isComplete24 =
    validCellCount === ASSESSMENT_CELL_COUNT &&
    missingCellCount === 0 &&
    pendingCellCount === 0;

  const totalPoints = isComplete24 ? sumPoints : null;
  const scaledScore100 = isComplete24
    ? Math.round((sumPoints / ASSESSMENT_MAX_POINTS) * 1000) / 10
    : null;

  const level2RatePercent =
    validCellCount > 0 ? Math.round((level2Count / validCellCount) * 1000) / 10 : null;

  const needsReview =
    hasZeroChoice || (scaledScore100 !== null && scaledScore100 < reviewThreshold);

  let statusMessage = 'Đủ 24/24 ô chấm hợp lệ.';
  if (!isComplete24) {
    const parts: string[] = [];
    if (pendingCellCount > 0) parts.push(`${pendingCellCount} ô chờ giáo viên chấm`);
    if (missingCellCount > 0) parts.push(`${missingCellCount} ô thiếu dữ liệu`);
    statusMessage = `Chưa đủ 24 ô hợp lệ (${parts.join(', ')}) — không quy đổi điểm tổng.`;
  }

  return {
    learnerAliasId,
    timepoint,
    setId: scenarioScores[0]?.assessmentSetId,
    totalPoints,
    scaledScore100,
    validCellCount,
    missingCellCount,
    pendingCellCount,
    level2Count,
    level2RatePercent,
    hasZeroChoice,
    needsReview,
    statusMessage,
    competencyTotals,
  };
}

export interface PairedProgressItem {
  learnerAliasId: string;
  fromScore: number;
  toScore: number;
  delta: number;
}

export interface ExcludedPairItem {
  learnerAliasId: string;
  reason: string;
}

export interface PairedProgressSummary {
  label: string;
  matchedPairs: PairedProgressItem[];
  excludedPairs: ExcludedPairItem[];
  meanDelta: number | null;
}

/**
 * Computes T1 - T0 or T2 - T1 strictly on matched learnerAliasIds with valid complete scores.
 * Reports excluded learners and explicit reasons.
 */
export function computePairedProgress(
  learnerAliasIds: string[],
  fromTimepoint: AssessmentTimepoint,
  toTimepoint: AssessmentTimepoint,
  allAssessmentScores: AssessmentScore[],
  reviewThreshold: number = 75
): PairedProgressSummary {
  const matchedPairs: PairedProgressItem[] = [];
  const excludedPairs: ExcludedPairItem[] = [];

  for (const aliasId of learnerAliasIds) {
    const fromScores = allAssessmentScores.filter(
      (s) => s.learnerAliasId === aliasId && s.assessmentTimepoint === fromTimepoint
    );
    const toScores = allAssessmentScores.filter(
      (s) => s.learnerAliasId === aliasId && s.assessmentTimepoint === toTimepoint
    );

    if (fromScores.length === 0 && toScores.length === 0) {
      continue; // Learner hasn't participated in either timepoint
    }

    const fromCalc = computeAssessmentSummary(aliasId, fromTimepoint, fromScores, reviewThreshold);
    const toCalc = computeAssessmentSummary(aliasId, toTimepoint, toScores, reviewThreshold);

    if (fromCalc.scaledScore100 === null && toCalc.scaledScore100 === null) {
      excludedPairs.push({
        learnerAliasId: aliasId,
        reason: `Cả ${fromTimepoint} và ${toTimepoint} chưa đủ 24 ô chấm hợp lệ`,
      });
    } else if (fromCalc.scaledScore100 === null) {
      excludedPairs.push({
        learnerAliasId: aliasId,
        reason: `Thiếu hoặc chờ chấm ở ${fromTimepoint} (${fromCalc.validCellCount}/24 ô hợp lệ)`,
      });
    } else if (toCalc.scaledScore100 === null) {
      excludedPairs.push({
        learnerAliasId: aliasId,
        reason: `Thiếu hoặc chờ chấm ở ${toTimepoint} (${toCalc.validCellCount}/24 ô hợp lệ)`,
      });
    } else {
      matchedPairs.push({
        learnerAliasId: aliasId,
        fromScore: fromCalc.scaledScore100,
        toScore: toCalc.scaledScore100,
        delta: Math.round((toCalc.scaledScore100 - fromCalc.scaledScore100) * 10) / 10,
      });
    }
  }

  const meanDelta =
    matchedPairs.length > 0
      ? Math.round(
          (matchedPairs.reduce((acc, p) => acc + p.delta, 0) / matchedPairs.length) * 10
        ) / 10
      : null;

  return {
    label: `${toTimepoint} − ${fromTimepoint}`,
    matchedPairs,
    excludedPairs,
    meanDelta,
  };
}

/**
 * Deterministic stable A->B or B->A order-balancing assignment for T0/T1, and C for T2.
 * Note: This is order balancing, NOT a control group.
 */
export function buildStableAssignment(learnerAliasId: string, nowIso: string = new Date().toISOString()): Assignment {
  let hash = 0;
  for (let i = 0; i < learnerAliasId.length; i++) {
    hash = (hash * 31 + learnerAliasId.charCodeAt(i)) % 10000;
  }
  const orderPair: 'A_to_B' | 'B_to_A' = hash % 2 === 0 ? 'A_to_B' : 'B_to_A';
  return {
    id: `assign_${learnerAliasId}`,
    learnerAliasId,
    orderPair,
    t0Set: orderPair === 'A_to_B' ? 'A' : 'B',
    t1Set: orderPair === 'A_to_B' ? 'B' : 'A',
    t2Set: 'C',
    t0Week: 'Tuần 1 (Đo đầu vào T0)',
    t1Week: 'Cuối tuần 4 (Đo sau luyện T1)',
    t2Week: 'Tuần 6 (Đo ghi nhớ T2)',
    assignedAt: nowIso,
    note: 'Cân bằng thứ tự bộ đề A↔B giữa T0 và T1; T2 dùng bộ C. Đây là cân bằng thứ tự đề, không phải nhóm đối chứng.',
  };
}

/**
 * Transparent rule-based review recommendation engine (§11 & §12).
 * Never described as AI advice; displays explicit rule reasons and allows teacher override.
 */
export function generateTransparentReviewSchedules(
  learnerAliasId: string,
  scores: AssessmentScore[],
  publishedPracticeScenarios: Scenario[],
  reviewThreshold: number = 75,
  nowIso: string = new Date().toISOString()
): ReviewSchedule[] {
  const recommendations: ReviewSchedule[] = [];
  const seenKeys = new Set<string>();

  for (const sc of scores) {
    const scenario = publishedPracticeScenarios.find((item) => item.id === sc.scenarioId);

    // Rule 1: Nhận diện chưa đạt (< 2) -> bài khác cùng nhóm nguy cơ
    if (sc.cells.nhanDien.kind === 'scored' && sc.cells.nhanDien.value < 2) {
      const sibling =
        publishedPracticeScenarios.find(
          (item) =>
            scenario &&
            item.hazardType === scenario.hazardType &&
            item.id !== scenario.id
        ) || publishedPracticeScenarios[0];

      if (sibling) {
        const key = `${sibling.id}_N1_N2`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          recommendations.push({
            id: `rev_${learnerAliasId}_${sibling.id}_n1n2`,
            learnerAliasId,
            scenarioId: sibling.id,
            targetStep: 'N1_N2',
            reasonRule: `Quy tắc minh bạch: Năng lực Nhận diện ở ${sc.scenarioCode} đạt ${sc.cells.nhanDien.value}/2 → gợi ý bài cùng nhóm nguy cơ để luyện quan sát vùng khuất.`,
            status: 'pending',
            assignedAt: nowIso,
          });
        }
      }
    }

    // Rule 2: Lựa chọn chưa an toàn (0 hoặc 1) -> luyện bước NGHĨ (N3)
    if (sc.cells.luaChon.kind === 'scored' && sc.cells.luaChon.value < 2) {
      const targetId = scenario ? scenario.id : publishedPracticeScenarios[0]?.id;
      if (targetId) {
        const key = `${targetId}_N3`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          recommendations.push({
            id: `rev_${learnerAliasId}_${targetId}_n3`,
            learnerAliasId,
            scenarioId: targetId,
            targetStep: 'N3',
            reasonRule:
              sc.cells.luaChon.value === 0
                ? `Quy tắc minh bạch: Có lựa chọn 0 điểm (nguy cơ cao) ở ${sc.scenarioCode} → ưu tiên luyện lại bước N3 – NGHĨ.`
                : `Quy tắc minh bạch: Lựa chọn ở ${sc.scenarioCode} đạt 1/2 → củng cố điều kiện xử lý an toàn ở bước N3 – NGHĨ.`,
            status: 'pending',
            assignedAt: nowIso,
          });
        }
      }
    }

    // Rule 3: Giải thích thiếu căn cứ (< 2 sau khi giáo viên chấm) -> củng cố NGẤM (N4)
    if (sc.cells.giaiThich.kind === 'scored' && sc.cells.giaiThich.value < 2) {
      const targetId = scenario ? scenario.id : publishedPracticeScenarios[0]?.id;
      if (targetId) {
        const key = `${targetId}_N4`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          recommendations.push({
            id: `rev_${learnerAliasId}_${targetId}_n4`,
            learnerAliasId,
            scenarioId: targetId,
            targetStep: 'N4',
            reasonRule: `Quy tắc minh bạch: Phần giải thích ở ${sc.scenarioCode} đạt ${sc.cells.giaiThich.value}/2 → củng cố chuỗi Dấu hiệu → Nguy cơ → Hành động tại bước N4 – NGẤM.`,
            status: 'pending',
            assignedAt: nowIso,
          });
        }
      }
    }
  }

  // Also check overall assessment threshold (< reviewThreshold)
  const timepoints: AssessmentTimepoint[] = ['T0', 'T1', 'T2'];
  for (const tp of timepoints) {
    const tpScores = scores.filter((s) => s.mode === 'assessment' && s.assessmentTimepoint === tp);
    if (tpScores.length > 0) {
      const summary = computeAssessmentSummary(learnerAliasId, tp, tpScores, reviewThreshold);
      if (summary.scaledScore100 !== null && summary.scaledScore100 < reviewThreshold) {
        const fallback = publishedPracticeScenarios[0];
        if (fallback && !seenKeys.has(`${fallback.id}_N3`)) {
          seenKeys.add(`${fallback.id}_N3`);
          recommendations.push({
            id: `rev_${learnerAliasId}_${tp}_threshold`,
            learnerAliasId,
            scenarioId: fallback.id,
            targetStep: 'N3',
            reasonRule: `Quy tắc đề xuất (giáo viên có thể điều chỉnh): Điểm bài đo ${tp} đạt ${summary.scaledScore100}/100, thấp hơn ngưỡng ${reviewThreshold}/100 → gợi ý ôn tập củng cố.`,
            status: 'pending',
            assignedAt: nowIso,
          });
        }
      }
    }
  }

  return recommendations;
}

/**
 * Deterministic shuffle of choice option IDs per attempt to verify scoring never relies on letter position 'B'.
 */
export function deterministicShuffleIds(ids: string[], seedStr: string): string[] {
  const arr = [...ids];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 33 + seedStr.charCodeAt(i)) % 100000;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
