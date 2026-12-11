import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  HelpCircle,
  Lightbulb,
  RefreshCw,
  Save,
  ShieldAlert,
} from 'lucide-react';
import {
  buildInitialScoreForAttempt,
  deterministicShuffleIds,
} from '../engine/scoring';
import {
  HAZARD_TYPE_LABELS,
  type AssessmentScore,
  type Attempt,
  type FiveNAnswers,
  type Scenario,
} from '../types/domain';
import { ScenarioDiagramSVG } from './ScenarioDiagramSVG';

interface FiveNLessonViewProps {
  scenario: Scenario;
  learnerAliasId: string;
  existingAttempts: Attempt[];
  mode: 'practice' | 'review';
  onSaveAttempt: (attempt: Attempt, score?: AssessmentScore) => void;
  onExitToMap: () => void;
  onOpenPassport: () => void;
  onStartRecommendedScenario: (scenarioId: string) => void;
  publishedPracticeScenarios: Scenario[];
}

const STEP_META = [
  { num: 1 as const, short: 'N1 – NHÌN', desc: 'Quan sát vùng nhìn thấy và vùng khuất' },
  { num: 2 as const, short: 'N2 – NHẬN', desc: 'Nhận diện dấu hiệu và tách điều chưa biết' },
  { num: 3 as const, short: 'N3 – NGHĨ', desc: 'Dự đoán diễn biến và chọn cách xử lý' },
  { num: 4 as const, short: 'N4 – NGẤM', desc: 'Phản hồi đã chuẩn bị và diễn đạt bằng lời em' },
  { num: 5 as const, short: 'N5 – NHỚ', desc: 'Tình huống biến thể và gợi ý ôn tập' },
];

function createFreshAttempt(
  scenario: Scenario,
  learnerAliasId: string,
  mode: 'practice' | 'review',
  previousAttemptsCount: number
): Attempt {
  const now = new Date().toISOString();
  const attemptNumber = previousAttemptsCount + 1;
  const id = `att_${learnerAliasId}_${scenario.id}_${attemptNumber}_${Date.now()}`;
  const shuffledActionIds = deterministicShuffleIds(
    scenario.n3ActionOptions.map((o) => o.id),
    `${learnerAliasId}_${scenario.id}_${attemptNumber}`
  );

  return {
    id,
    learnerAliasId,
    scenarioId: scenario.id,
    scenarioCode: scenario.code,
    contentVersion: scenario.version,
    mode,
    attemptNumber,
    isFirstAttempt: previousAttemptsCount === 0,
    status: 'in_progress',
    currentStep: 1,
    answers: {
      n1SelectedZoneIds: [],
      n2SelectedCueIds: [],
      n2EvidenceNote: '',
      n2HintViewed: false,
      n3PredictionOptionId: '',
      n3ActionOptionId: '',
      n3ActionOptionOrder: shuffledActionIds,
      n3ConditionNote: '',
      n4OwnWordsReflection: '',
      n5VariantOptionId: '',
    },
    startedAt: now,
    updatedAt: now,
    locked: false,
  };
}

export const FiveNLessonView: React.FC<FiveNLessonViewProps> = ({
  scenario,
  learnerAliasId,
  existingAttempts,
  mode,
  onSaveAttempt,
  onExitToMap,
  onOpenPassport,
  onStartRecommendedScenario,
  publishedPracticeScenarios,
}) => {
  const scenarioAttempts = useMemo(
    () =>
      existingAttempts
        .filter(
          (a) =>
            a.learnerAliasId === learnerAliasId &&
            a.scenarioId === scenario.id &&
            a.mode !== 'assessment'
        )
        .sort((a, b) => a.attemptNumber - b.attemptNumber),
    [existingAttempts, learnerAliasId, scenario.id]
  );

  const [attempt, setAttempt] = useState<Attempt>(() => {
    const inProgress = scenarioAttempts.find((a) => a.status === 'in_progress');
    if (inProgress) return inProgress;
    return createFreshAttempt(scenario, learnerAliasId, mode, scenarioAttempts.length);
  });

  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);

  // Reset local draft when switching to a different scenario or learner alias
  useEffect(() => {
    const inProgress = scenarioAttempts.find((a) => a.status === 'in_progress');
    if (inProgress) {
      setAttempt(inProgress);
    } else {
      setAttempt(createFreshAttempt(scenario, learnerAliasId, mode, scenarioAttempts.length));
    }
    setStepError(null);
    setSaveBanner(null);
  }, [scenario.id, learnerAliasId]);

  const orderedActionOptions = useMemo(() => {
    const order = attempt.answers.n3ActionOptionOrder || [];
    const byId = new Map(scenario.n3ActionOptions.map((o) => [o.id, o]));
    const ordered = order.map((id) => byId.get(id)).filter(Boolean) as typeof scenario.n3ActionOptions;
    const remaining = scenario.n3ActionOptions.filter((o) => !order.includes(o.id));
    return [...ordered, ...remaining];
  }, [scenario.n3ActionOptions, attempt.answers.n3ActionOptionOrder]);

  const updateAnswers = (patch: Partial<FiveNAnswers>) => {
    setStepError(null);
    setAttempt((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      answers: {
        ...prev.answers,
        ...patch,
      },
    }));
  };

  const persistDraft = (nextAttempt: Attempt, message?: string) => {
    onSaveAttempt(nextAttempt);
    if (message) {
      setSaveBanner(message);
      setTimeout(() => setSaveBanner(null), 3200);
    }
  };

  const handleSaveProgressButton = () => {
    const updated: Attempt = {
      ...attempt,
      updatedAt: new Date().toISOString(),
    };
    setAttempt(updated);
    persistDraft(updated, 'Đã lưu bài đang làm vào bộ nhớ cục bộ. Em có thể quay lại tiếp tục sau.');
  };

  const handleNextStep = () => {
    setStepError(null);
    const now = new Date().toISOString();

    if (attempt.currentStep === 1) {
      if (attempt.answers.n1SelectedZoneIds.length === 0) {
        setStepError('Hãy đánh dấu ít nhất 1 vùng trên sơ đồ (hoặc danh sách bên dưới) trước khi chuyển sang N2.');
        return;
      }
      const next: Attempt = {
        ...attempt,
        currentStep: 2,
        updatedAt: now,
        answers: { ...attempt.answers, n1SavedAt: now },
      };
      setAttempt(next);
      persistDraft(next);
      return;
    }

    if (attempt.currentStep === 2) {
      if (attempt.answers.n2SelectedCueIds.length === 0) {
        setStepError('Hãy chọn ít nhất 1 dấu hiệu nguy cơ trước khi lưu câu trả lời bước N2.');
        return;
      }
      const next: Attempt = {
        ...attempt,
        currentStep: 3,
        updatedAt: now,
        answers: { ...attempt.answers, n2SavedAt: attempt.answers.n2SavedAt || now },
      };
      setAttempt(next);
      persistDraft(next);
      return;
    }

    if (attempt.currentStep === 3) {
      if (!attempt.answers.n3PredictionOptionId) {
        setStepError('Hãy chọn 1 dự đoán diễn biến trước khi tiếp tục.');
        return;
      }
      if (!attempt.answers.n3ActionOptionId) {
        setStepError('Hãy chọn 1 cách xử lý trước khi xem phản hồi ở bước N4.');
        return;
      }
      const next: Attempt = {
        ...attempt,
        currentStep: 4,
        updatedAt: now,
        answers: { ...attempt.answers, n3SavedAt: now },
      };
      setAttempt(next);
      persistDraft(next);
      return;
    }

    if (attempt.currentStep === 4) {
      if (attempt.answers.n4OwnWordsReflection.trim().length < 10) {
        setStepError('Hãy viết ít nhất 1 câu ngắn bằng lời của em (tối thiểu 10 ký tự) để lưu cho giáo viên chấm.');
        return;
      }
      const next: Attempt = {
        ...attempt,
        currentStep: 5,
        updatedAt: now,
        answers: { ...attempt.answers, n4SavedAt: now },
      };
      setAttempt(next);
      persistDraft(next);
      return;
    }
  };

  const handleSaveN2BeforeHint = () => {
    if (attempt.answers.n2SelectedCueIds.length === 0) {
      setStepError('Em cần chọn ít nhất 1 dấu hiệu và bấm lưu câu trả lời trước khi xem gợi ý.');
      return;
    }
    const now = new Date().toISOString();
    const next: Attempt = {
      ...attempt,
      updatedAt: now,
      answers: {
        ...attempt.answers,
        n2SavedAt: now,
      },
    };
    setAttempt(next);
    persistDraft(next, 'Đã lưu câu trả lời N2 trước khi mở gợi ý.');
  };

  const handleSubmitN5Final = () => {
    if (!attempt.answers.n5VariantOptionId) {
      setStepError('Hãy chọn câu trả lời cho tình huống biến thể trước khi xem lời giải và hoàn thành bài.');
      return;
    }
    const now = new Date().toISOString();
    const finalized: Attempt = {
      ...attempt,
      status: 'submitted',
      locked: true,
      updatedAt: now,
      submittedAt: now,
      answers: {
        ...attempt.answers,
        n5SubmittedAt: now,
      },
    };
    const initialScore = buildInitialScoreForAttempt(finalized, scenario, now);
    setAttempt(finalized);
    onSaveAttempt(finalized, initialScore);
    setSaveBanner(
      finalized.isFirstAttempt
        ? 'Đã hoàn thành Lần đầu tiên và lưu kết quả. Phần giải thích tự do đã chuyển chờ giáo viên chấm.'
        : `Đã lưu Lượt luyện lại thứ ${finalized.attemptNumber} riêng biệt (không ghi đè lịch sử lần đầu).`
    );
  };

  const handleStartNewRetry = () => {
    const nextRetry = createFreshAttempt(
      scenario,
      learnerAliasId,
      'review',
      scenarioAttempts.length
    );
    setAttempt(nextRetry);
    setStepError(null);
    setSaveBanner('Đã mở lượt luyện mới. Điểm lần đầu trước đó vẫn được giữ nguyên.');
  };

  const chosenFeedback =
    scenario.n4FeedbackByOption[attempt.answers.n3ActionOptionId] ||
    scenario.n4FeedbackByOption[scenario.n3CorrectActionId];

  const chosenActionObj = scenario.n3ActionOptions.find(
    (o) => o.id === attempt.answers.n3ActionOptionId
  );

  const recommendedSibling = useMemo(() => {
    return (
      publishedPracticeScenarios.find(
        (s) => s.hazardType === scenario.hazardType && s.id !== scenario.id
      ) || publishedPracticeScenarios.find((s) => s.id !== scenario.id)
    );
  }, [publishedPracticeScenarios, scenario]);

  return (
    <div className="space-y-6">
      {/* Top context strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExitToMap}
          className="inline-flex items-center gap-2 text-base font-medium text-[#102A43] hover:text-[#16835C] min-h-[44px] px-2 -ml-2"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>Quay lại Bản đồ đường quen</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-600">
            Mã học sinh: <strong className="font-mono-tabular text-[#102A43]">{learnerAliasId}</strong> ·{' '}
            {attempt.isFirstAttempt ? 'Lần làm đầu tiên' : `Lượt luyện lại #${attempt.attemptNumber}`}
          </span>
          {!attempt.locked && (
            <button
              type="button"
              onClick={handleSaveProgressButton}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-[#102A43] hover:bg-slate-50 min-h-[44px]"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Lưu bài dở</span>
            </button>
          )}
        </div>
      </div>

      {/* Lesson Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="text-sm text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono-tabular font-semibold text-[#102A43]">{scenario.code}</span>
          <span aria-hidden="true">·</span>
          <span>{HAZARD_TYPE_LABELS[scenario.hazardType]}</span>
          <span aria-hidden="true">·</span>
          <span>Phiên bản v{scenario.version}</span>
          <span aria-hidden="true">·</span>
          <span>{scenario.originLabel}</span>
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102A43]">{scenario.title}</h1>
        <p className="mt-2 text-base text-slate-700 leading-relaxed">{scenario.contextSummary}</p>

        {/* 5N Step Indicator */}
        <nav aria-label="Tiến trình 5 bước 5N" className="mt-6">
          <ol className="grid grid-cols-5 gap-2">
            {STEP_META.map((st) => {
              const isCurrent = attempt.currentStep === st.num;
              const isPast = attempt.currentStep > st.num || attempt.status === 'submitted';
              const canJump = st.num <= attempt.currentStep || attempt.status === 'submitted';
              return (
                <li key={st.num}>
                  <button
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (canJump) {
                        setStepError(null);
                        setAttempt((prev) => ({ ...prev, currentStep: st.num }));
                      }
                    }}
                    className={`w-full text-left p-2.5 sm:p-3 rounded-lg border transition-colors min-h-[56px] ${
                      isCurrent
                        ? 'border-[#102A43] bg-[#102A43] text-white'
                        : isPast
                          ? 'border-[#16835C]/40 bg-[#16835C]/5 text-[#102A43] hover:bg-[#16835C]/10'
                          : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-bold whitespace-nowrap truncate">
                      {st.short}
                    </div>
                    <div
                      className={`hidden md:block text-xs mt-0.5 truncate ${
                        isCurrent ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      {st.desc}
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Save / Error notifications */}
      {saveBanner && (
        <div
          role="status"
          className="rounded-lg border border-[#16835C]/40 bg-[#16835C]/10 px-4 py-3 text-base text-[#102A43] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-5 h-5 text-[#16835C] shrink-0" aria-hidden="true" />
          <span>{saveBanner}</span>
        </div>
      )}
      {stepError && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-base text-red-900 flex items-center gap-2.5"
        >
          <AlertTriangle className="w-5 h-5 text-red-700 shrink-0" aria-hidden="true" />
          <span>{stepError}</span>
        </div>
      )}

      {/* STEP 1: N1 - NHÌN */}
      {attempt.currentStep === 1 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3">
            <Eye className="w-6 h-6 text-[#16835C] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-[#102A43]">Bước N1 – NHÌN: Quan sát sơ đồ tình huống</h2>
              <p className="mt-1 text-base text-slate-700">{scenario.n1Prompt}</p>
            </div>
          </div>

          <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-950">
            <strong>Lưu ý quan sát khoa học:</strong> {scenario.n1StaticImageNote}
          </div>

          <ScenarioDiagramSVG
            scenario={scenario}
            selectedZoneIds={attempt.answers.n1SelectedZoneIds}
            interactive={!attempt.locked}
            showZoneTypes={false}
            onToggleZone={(zoneId) => {
              const current = attempt.answers.n1SelectedZoneIds;
              const next = current.includes(zoneId)
                ? current.filter((id) => id !== zoneId)
                : [...current, zoneId];
              updateAnswers({ n1SelectedZoneIds: next });
            }}
          />

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-6 py-3 text-base font-semibold hover:bg-[#1a3d5f] min-h-[48px]"
            >
              <span>Lưu N1 và sang bước N2 – NHẬN</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: N2 - NHẬN */}
      {attempt.currentStep === 2 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#102A43]">
              Bước N2 – NHẬN: Dấu hiệu nguy cơ &amp; điều chưa biết
            </h2>
            <p className="mt-1 text-base text-slate-700">
              Chọn các dấu hiệu và nhận định có căn cứ. Chú ý phân biệt rõ <strong>điều em đã quan sát trực tiếp</strong> với <strong>điều chưa biết sau vật cản</strong>.
            </p>
          </div>

          <div className="space-y-3">
            {scenario.n2Cues.map((cue) => {
              const checked = attempt.answers.n2SelectedCueIds.includes(cue.id);
              return (
                <label
                  key={cue.id}
                  className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors min-h-[52px] ${
                    checked
                      ? 'border-[#102A43] bg-[#102A43]/5'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={attempt.locked}
                    checked={checked}
                    onChange={() => {
                      const prev = attempt.answers.n2SelectedCueIds;
                      const next = prev.includes(cue.id)
                        ? prev.filter((id) => id !== cue.id)
                        : [...prev, cue.id];
                      updateAnswers({ n2SelectedCueIds: next });
                    }}
                    className="mt-1 h-5 w-5 accent-[#16835C] shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="text-base text-[#102A43] font-medium">{cue.text}</div>
                    <div className="text-xs text-slate-500">
                      Phân loại nhận thức:{' '}
                      {cue.category === 'observed'
                        ? 'Điều quan sát trực tiếp trên hình'
                        : 'Điều chưa biết / giả định cần cảnh giác'}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          <div>
            <label htmlFor="n2-evidence" className="block text-base font-medium text-[#102A43] mb-1.5">
              Ghi ngắn căn cứ em vừa quan sát (tùy chọn):
            </label>
            <textarea
              id="n2-evidence"
              rows={2}
              disabled={attempt.locked}
              value={attempt.answers.n2EvidenceNote}
              onChange={(e) => updateAnswers({ n2EvidenceNote: e.target.value })}
              placeholder="Ví dụ: Tường rào che hết đường bên phải nên không thấy xe đang đi tới..."
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-base text-[#102A43]"
            />
          </div>

          {/* Save answer BEFORE unlocking hint */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-slate-700">
                {attempt.answers.n2SavedAt
                  ? 'Đã lưu câu trả lời N2. Em có thể xem gợi ý kiểm tra lại tư duy quan sát.'
                  : 'Cần lưu câu trả lời N2 trước khi mở gợi ý để rèn thói quen tự nhận diện.'}
              </div>
              {!attempt.answers.n2SavedAt ? (
                <button
                  type="button"
                  onClick={handleSaveN2BeforeHint}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#102A43] bg-white px-4 py-2 text-sm font-medium text-[#102A43] hover:bg-slate-100 min-h-[44px]"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>Lưu câu trả lời N2</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => updateAnswers({ n2HintViewed: !attempt.answers.n2HintViewed })}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#F5B942] px-4 py-2 text-sm font-semibold text-[#102A43] hover:bg-[#eab034] min-h-[44px]"
                >
                  <HelpCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{attempt.answers.n2HintViewed ? 'Ẩn gợi ý' : 'Xem gợi ý'}</span>
                </button>
              )}
            </div>

            {attempt.answers.n2SavedAt && attempt.answers.n2HintViewed && (
              <p className="text-base text-[#102A43] pt-2 border-t border-slate-200">
                <strong>Gợi ý nhận diện:</strong> {scenario.n2Hint}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAttempt((prev) => ({ ...prev, currentStep: 1 }))}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-base font-medium text-[#102A43] hover:bg-slate-50 min-h-[48px]"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              <span>Quay lại N1</span>
            </button>
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-6 py-3 text-base font-semibold hover:bg-[#1a3d5f] min-h-[48px]"
            >
              <span>Lưu N2 và sang bước N3 – NGHĨ</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: N3 - NGHĨ */}
      {attempt.currentStep === 3 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-[#102A43]">
              Bước N3 – NGHĨ: Dự đoán diễn biến &amp; lựa chọn xử lý
            </h2>
            <p className="mt-1 text-base text-slate-600">
              Năng lực <strong>Dự đoán</strong> và năng lực <strong>Lựa chọn xử lý</strong> được đánh giá riêng biệt. Thứ tự phương án được xáo trộn độc lập và chấm theo mã nội dung đáp án.
            </p>
          </div>

          {/* 3A: Prediction */}
          <fieldset className="space-y-3">
            <legend className="text-lg font-semibold text-[#102A43]">
              1. {scenario.n3PredictionPrompt}
            </legend>
            {scenario.n3PredictionOptions.map((opt, idx) => {
              const selected = attempt.answers.n3PredictionOptionId === opt.id;
              return (
                <label
                  key={opt.id}
                  className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer min-h-[52px] ${
                    selected
                      ? 'border-[#102A43] bg-[#102A43]/5'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="n3_prediction"
                    disabled={attempt.locked}
                    checked={selected}
                    onChange={() => updateAnswers({ n3PredictionOptionId: opt.id })}
                    className="mt-1 h-5 w-5 accent-[#16835C] shrink-0"
                  />
                  <span className="text-base text-[#102A43]">
                    <strong>{String.fromCharCode(65 + idx)}.</strong> {opt.text}
                  </span>
                </label>
              );
            })}
          </fieldset>

          {/* 3B: Action Choice (shuffled per attempt, scored by ID) */}
          <fieldset className="space-y-3 pt-4 border-t border-slate-200">
            <legend className="text-lg font-semibold text-[#102A43]">
              2. {scenario.n3ActionPrompt}
            </legend>
            {orderedActionOptions.map((opt, idx) => {
              const selected = attempt.answers.n3ActionOptionId === opt.id;
              return (
                <label
                  key={opt.id}
                  className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer min-h-[52px] ${
                    selected
                      ? 'border-[#16835C] bg-[#16835C]/5'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="n3_action"
                    disabled={attempt.locked}
                    checked={selected}
                    onChange={() => updateAnswers({ n3ActionOptionId: opt.id })}
                    className="mt-1 h-5 w-5 accent-[#16835C] shrink-0"
                  />
                  <span className="text-base text-[#102A43]">
                    <strong>{String.fromCharCode(65 + idx)}.</strong> {opt.text}
                  </span>
                </label>
              );
            })}
          </fieldset>

          {/* 3C: Execution Conditions */}
          <div className="pt-4 border-t border-slate-200">
            <label htmlFor="n3-condition" className="block text-base font-semibold text-[#102A43] mb-1.5">
              3. {scenario.n3ConditionPrompt}
            </label>
            <textarea
              id="n3-condition"
              rows={2}
              disabled={attempt.locked}
              value={attempt.answers.n3ConditionNote}
              onChange={(e) => updateAnswers({ n3ConditionNote: e.target.value })}
              placeholder="Ví dụ: Phải giảm tốc từ trước vạch dừng, nhìn rõ hai hướng không có xe đang tới gần..."
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-base text-[#102A43]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAttempt((prev) => ({ ...prev, currentStep: 2 }))}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-base font-medium text-[#102A43] hover:bg-slate-50 min-h-[48px]"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              <span>Quay lại N2</span>
            </button>
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-6 py-3 text-base font-semibold hover:bg-[#1a3d5f] min-h-[48px]"
            >
              <span>Lưu lựa chọn &amp; xem phản hồi N4 – NGẤM</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 4: N4 - NGẤM */}
      {attempt.currentStep === 4 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6">
          <div className="flex items-start gap-3">
            <Lightbulb className="w-6 h-6 text-[#F5B942] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-[#102A43]">
                Bước N4 – NGẤM: Phản hồi đã chuẩn bị &amp; diễn đạt lại
              </h2>
              <p className="mt-1 text-base text-slate-600">
                Đối chiếu lựa chọn của em với chuỗi phân tích an toàn: <strong>Dấu hiệu → Nguy cơ → Lý do → Hành động phù hợp</strong>.
              </p>
            </div>
          </div>

          {/* Core takeaway callout */}
          <div className="rounded-xl bg-[#102A43] text-white p-5">
            <div className="text-sm text-[#F5B942] font-semibold">Thông điệp trọng tâm</div>
            <p className="mt-1 text-xl font-bold">{scenario.n4CoreTakeaway}</p>
          </div>

          {/* Prepared structured feedback for the chosen option */}
          {chosenFeedback && (
            <div
              className={`rounded-xl border p-5 space-y-4 ${
                chosenActionObj?.id === scenario.n3CorrectActionId
                  ? 'border-[#16835C] bg-[#16835C]/5'
                  : 'border-amber-400 bg-amber-50/70'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {chosenActionObj?.id === scenario.n3CorrectActionId ? (
                  <CheckCircle2 className="w-6 h-6 text-[#16835C] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-6 h-6 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <div className="text-sm text-slate-600">
                    Phương án em đã chọn: <strong>{chosenActionObj?.text}</strong>
                  </div>
                  <h3 className="text-lg font-bold text-[#102A43] mt-1">{chosenFeedback.headline}</h3>
                </div>
              </div>

              <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-base">
                <div className="rounded-lg bg-white border border-slate-200 p-4">
                  <dt className="text-sm font-semibold text-slate-500">1. Dấu hiệu nhận diện</dt>
                  <dd className="mt-1 text-[#102A43]">{chosenFeedback.sign}</dd>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-4">
                  <dt className="text-sm font-semibold text-slate-500">2. Nguy cơ có thể xảy ra</dt>
                  <dd className="mt-1 text-[#102A43]">{chosenFeedback.risk}</dd>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-4">
                  <dt className="text-sm font-semibold text-slate-500">3. Lý do cần xử lý thận trọng</dt>
                  <dd className="mt-1 text-[#102A43]">{chosenFeedback.reason}</dd>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-4">
                  <dt className="text-sm font-semibold text-[#16835C]">4. Hành động phù hợp &amp; an toàn</dt>
                  <dd className="mt-1 text-[#102A43] font-medium">{chosenFeedback.safeAction}</dd>
                </div>
              </dl>

              {chosenFeedback.warningNote && (
                <p className="text-sm font-medium text-red-900 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
                  Cảnh báo an toàn: {chosenFeedback.warningNote}
                </p>
              )}
            </div>
          )}

          {/* Annotated Diagram Reveal in N4 */}
          <ScenarioDiagramSVG
            scenario={scenario}
            selectedZoneIds={attempt.answers.n1SelectedZoneIds}
            interactive={false}
            showZoneTypes={true}
          />

          {/* Own-words reflection queued for Teacher Rubric Grading */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
            <label htmlFor="n4-reflection" className="block text-base font-semibold text-[#102A43]">
              {scenario.n4ReflectionPrompt}
            </label>
            <textarea
              id="n4-reflection"
              rows={4}
              disabled={attempt.locked}
              value={attempt.answers.n4OwnWordsReflection}
              onChange={(e) => updateAnswers({ n4OwnWordsReflection: e.target.value })}
              placeholder="Viết câu trả lời bằng lời của chính em..."
              className="w-full rounded-lg border border-slate-300 bg-white p-3.5 text-base text-[#102A43]"
            />
            <p className="text-sm text-slate-600">
              Quy tắc đánh giá minh bạch: Bài diễn đạt tự do của em sẽ chuyển sang trạng thái{' '}
              <strong>Chờ giáo viên chấm theo rubric 0–1–2</strong>. Ứng dụng không tự chấm bằng AI hoặc dò từ khóa máy móc.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAttempt((prev) => ({ ...prev, currentStep: 3 }))}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-base font-medium text-[#102A43] hover:bg-slate-50 min-h-[48px]"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              <span>Quay lại N3</span>
            </button>
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-6 py-3 text-base font-semibold hover:bg-[#1a3d5f] min-h-[48px]"
            >
              <span>Lưu N4 và sang bước N5 – NHỚ</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 5: N5 - NHỚ */}
      {attempt.currentStep === 5 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6">
          <div className="flex items-start gap-3">
            <BookOpen className="w-6 h-6 text-[#16835C] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-[#102A43]">
                Bước N5 – NHỚ: Tình huống biến thể &amp; củng cố
              </h2>
              <p className="mt-1 text-base text-slate-600">
                Điều kiện giao thông đã thay đổi. Hãy trả lời tình huống biến thể trước khi xem lời giải. Không thực hành các tình huống nguy hiểm giữa dòng xe thật.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
            <h3 className="text-lg font-bold text-[#102A43]">{scenario.n5Variant.title}</h3>
            <p className="text-base text-slate-700">
              <strong>Điểm thay đổi:</strong> {scenario.n5Variant.changedFactor}
            </p>
            <p className="text-base font-medium text-[#102A43]">{scenario.n5Variant.prompt}</p>

            <div className="space-y-3">
              {scenario.n5Variant.options.map((opt, idx) => {
                const selected = attempt.answers.n5VariantOptionId === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer min-h-[52px] ${
                      selected
                        ? 'border-[#102A43] bg-white'
                        : 'border-slate-200 bg-white/80 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="n5_variant"
                      disabled={attempt.locked}
                      checked={selected}
                      onChange={() => updateAnswers({ n5VariantOptionId: opt.id })}
                      className="mt-1 h-5 w-5 accent-[#16835C] shrink-0"
                    />
                    <span className="text-base text-[#102A43]">
                      <strong>{String.fromCharCode(65 + idx)}.</strong> {opt.text}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {!attempt.locked ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setAttempt((prev) => ({ ...prev, currentStep: 4 }))}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-base font-medium text-[#102A43] hover:bg-slate-50 min-h-[48px]"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                <span>Quay lại N4</span>
              </button>
              <button
                type="button"
                onClick={handleSubmitN5Final}
                className="inline-flex items-center gap-2 rounded-lg bg-[#16835C] text-white px-6 py-3 text-base font-semibold hover:bg-[#126b4b] min-h-[48px]"
              >
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>Nộp câu trả lời N5 &amp; xem lời giải</span>
              </button>
            </div>
          ) : (
            /* Post-submission explanation + transparent review guidance */
            <div className="space-y-5">
              <div
                className={`rounded-xl border p-5 space-y-2 ${
                  attempt.answers.n5VariantOptionId === scenario.n5Variant.correctOptionId
                    ? 'border-[#16835C] bg-[#16835C]/5'
                    : 'border-amber-400 bg-amber-50'
                }`}
              >
                <div className="font-bold text-lg text-[#102A43]">
                  {attempt.answers.n5VariantOptionId === scenario.n5Variant.correctOptionId
                    ? 'Em đã đánh giá đúng biến thể!'
                    : 'Cần chú ý đánh giá lại trong tình huống biến thể'}
                </div>
                <p className="text-base text-slate-800">{scenario.n5Variant.explanation}</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                <h4 className="font-bold text-base text-[#102A43]">
                  Gợi ý lịch ôn &amp; bước tiếp theo (Quy tắc minh bạch)
                </h4>
                <ul className="list-disc pl-5 space-y-1.5 text-base text-slate-700">
                  <li>
                    Lần làm này đã được khóa và lưu thành{' '}
                    <strong>
                      {attempt.isFirstAttempt
                        ? 'Lần đầu tiên (không bị ghi đè)'
                        : `Lượt luyện lại #${attempt.attemptNumber}`}
                    </strong>
                    .
                  </li>
                  <li>
                    Phần diễn đạt tự do ở N4 đang ở trạng thái <strong>Chờ giáo viên chấm</strong> theo rubric 0–1–2.
                  </li>
                  <li>
                    Gợi ý ôn tập nhắc lại sau 3–7 ngày để củng cố trí nhớ tình huống (giáo viên có thể điều chỉnh lịch ôn).
                  </li>
                </ul>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onOpenPassport}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-5 py-3 text-base font-semibold hover:bg-[#1a3d5f] min-h-[48px]"
                  >
                    <span>Xem Hộ chiếu năng lực</span>
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>

                  {recommendedSibling && (
                    <button
                      type="button"
                      onClick={() => onStartRecommendedScenario(recommendedSibling.id)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#16835C] text-white px-5 py-3 text-base font-semibold hover:bg-[#126b4b] min-h-[48px]"
                    >
                      <span>Mở bài gợi ý: {recommendedSibling.code}</span>
                      <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleStartNewRetry}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-base font-medium text-[#102A43] hover:bg-slate-100 min-h-[48px]"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>Luyện lại (lưu lượt mới)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
