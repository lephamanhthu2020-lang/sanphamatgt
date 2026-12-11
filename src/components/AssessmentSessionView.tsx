import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Lock, Printer } from 'lucide-react';
import { buildInitialScoreForAttempt, deterministicShuffleIds } from '../engine/scoring';
import type {
  AssessmentScore,
  AssessmentSetId,
  AssessmentTimepoint,
  Assignment,
  Attempt,
  Scenario,
} from '../types/domain';
import { ScenarioDiagramSVG } from './ScenarioDiagramSVG';

interface AssessmentSessionViewProps {
  learnerAliasId: string;
  assignment: Assignment;
  assessmentScenarios: Scenario[];
  existingAttempts: Attempt[];
  onSubmitAssessmentBatch: (attempts: Attempt[], scores: AssessmentScore[]) => void;
  onOpenPassport: () => void;
}

interface DraftResponse {
  n1Zones: string[];
  n2Cues: string[];
  n3PredId: string;
  n3ActId: string;
  n4Explanation: string;
}

export const AssessmentSessionView: React.FC<AssessmentSessionViewProps> = ({
  learnerAliasId,
  assignment,
  assessmentScenarios,
  existingAttempts,
  onSubmitAssessmentBatch,
  onOpenPassport,
}) => {
  const [selectedTimepoint, setSelectedTimepoint] = useState<AssessmentTimepoint>('T0');
  const [activeIndex, setActiveIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const activeSetId: AssessmentSetId =
    selectedTimepoint === 'T0'
      ? assignment.t0Set
      : selectedTimepoint === 'T1'
        ? assignment.t1Set
        : assignment.t2Set;

  const setScenarios = useMemo(
    () => assessmentScenarios.filter((s) => s.pool === `assessment_${activeSetId}`).slice(0, 6),
    [assessmentScenarios, activeSetId]
  );

  const alreadySubmittedForTp = useMemo(
    () =>
      existingAttempts.some(
        (a) =>
          a.learnerAliasId === learnerAliasId &&
          a.mode === 'assessment' &&
          a.assessmentTimepoint === selectedTimepoint &&
          a.status === 'submitted'
      ),
    [existingAttempts, learnerAliasId, selectedTimepoint]
  );

  const [responses, setResponses] = useState<Record<string, DraftResponse>>({});

  const getResp = (scId: string): DraftResponse =>
    responses[scId] || {
      n1Zones: [],
      n2Cues: [],
      n3PredId: '',
      n3ActId: '',
      n4Explanation: '',
    };

  const updateResp = (scId: string, patch: Partial<DraftResponse>) => {
    setResponses((prev) => ({
      ...prev,
      [scId]: { ...getResp(scId), ...patch },
    }));
  };

  const handleSubmitAllSix = () => {
    const now = new Date().toISOString();
    const newAttempts: Attempt[] = [];
    const newScores: AssessmentScore[] = [];

    for (const sc of setScenarios) {
      const r = getResp(sc.id);
      const shuffledOrder = deterministicShuffleIds(
        sc.n3ActionOptions.map((o) => o.id),
        `${learnerAliasId}_${selectedTimepoint}_${sc.id}`
      );
      const att: Attempt = {
        id: `assess_${learnerAliasId}_${selectedTimepoint}_${sc.id}_${Date.now()}`,
        learnerAliasId,
        scenarioId: sc.id,
        scenarioCode: sc.code,
        contentVersion: sc.version,
        mode: 'assessment',
        attemptNumber: 1,
        isFirstAttempt: true,
        assessmentTimepoint: selectedTimepoint,
        assessmentSetId: activeSetId,
        status: 'submitted',
        currentStep: 5,
        answers: {
          n1SelectedZoneIds: r.n1Zones,
          n2SelectedCueIds: r.n2Cues,
          n2EvidenceNote: '',
          n3PredictionOptionId: r.n3PredId,
          n3ActionOptionId: r.n3ActId,
          n3ActionOptionOrder: shuffledOrder,
          n3ConditionNote: '',
          n4OwnWordsReflection: r.n4Explanation,
          n5VariantOptionId: '',
        },
        startedAt: now,
        updatedAt: now,
        submittedAt: now,
        locked: true,
      };
      newAttempts.push(att);
      newScores.push(buildInitialScoreForAttempt(att, sc, now));
    }

    onSubmitAssessmentBatch(newAttempts, newScores);
    setSubmittedNotice(true);
    setStarted(false);
  };

  const currentScenario = setScenarios[activeIndex];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-sm text-slate-500">
              Bản thử nghiệm – dữ liệu minh họa · Phân công ổn định:{' '}
              <strong className="text-[#102A43]">
                {assignment.orderPair === 'A_to_B' ? 'T0: Bộ A → T1: Bộ B → T2: Bộ C' : 'T0: Bộ B → T1: Bộ A → T2: Bộ C'}
              </strong>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-[#102A43]">
              Chế độ đánh giá năng lực 5N (T0 / T1 / T2)
            </h1>
            <p className="mt-1.5 text-base text-slate-600 max-w-3xl">
              Mỗi đợt đo gồm 6 tình huống mới tách khỏi 12 bài luyện. Trong lúc làm bài đo, hệ thống thu câu trả lời và phần giải thích trước, <strong>không hiển thị gợi ý hay phản hồi NGẤM</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#102A43] hover:bg-slate-50 min-h-[44px]"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>In phiếu đánh giá</span>
          </button>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Lưu ý về bản demo ngoại tuyến:</strong> Đáp án nằm trong gói JSON cục bộ có thể bị xem kỹ thuật trên trình duyệt. Khi chưa có máy chủ bảo vệ đề/đáp án, bài đo trực tuyến chỉ mang tính minh họa — giáo viên nên in phiếu giấy để tổ chức đo có kiểm soát trên lớp. Phân công A↔B chỉ nhằm cân bằng thứ tự bộ đề, không phải nhóm đối chứng.
          </div>
        </div>

        {/* Select Timepoint T0 / T1 / T2 */}
        <div className="flex flex-wrap gap-2 pt-2">
          {(['T0', 'T1', 'T2'] as AssessmentTimepoint[]).map((tp) => {
            const setForTp =
              tp === 'T0' ? assignment.t0Set : tp === 'T1' ? assignment.t1Set : assignment.t2Set;
            const done = existingAttempts.some(
              (a) =>
                a.learnerAliasId === learnerAliasId &&
                a.mode === 'assessment' &&
                a.assessmentTimepoint === tp &&
                a.status === 'submitted'
            );
            return (
              <button
                key={tp}
                type="button"
                disabled={started}
                onClick={() => {
                  setSelectedTimepoint(tp);
                  setActiveIndex(0);
                  setSubmittedNotice(false);
                }}
                className={`px-4 py-2.5 rounded-lg border text-sm font-semibold min-h-[44px] transition-colors ${
                  selectedTimepoint === tp
                    ? 'border-[#102A43] bg-[#102A43] text-white'
                    : 'border-slate-300 bg-white text-[#102A43] hover:bg-slate-50'
                } ${started ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                {tp} · Bộ {setForTp} {done ? '(Đã nộp & khóa)' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {submittedNotice && (
        <div className="rounded-xl border border-[#16835C] bg-[#16835C]/10 p-5 space-y-3">
          <div className="flex items-center gap-2.5 font-bold text-lg text-[#102A43]">
            <CheckCircle2 className="w-6 h-6 text-[#16835C]" aria-hidden="true" />
            <span>Đã nộp và khóa bài đánh giá {selectedTimepoint} (Bộ {activeSetId})</span>
          </div>
          <p className="text-base text-slate-700">
            Câu đóng đã chấm theo ID đáp án đã duyệt; các câu giải thích tự do đã chuyển sang hàng chờ giáo viên chấm theo rubric 0–1–2. Điểm tổng trên thang 100 chỉ được quy đổi khi đủ 24/24 ô chấm hợp lệ.
          </p>
          <button
            type="button"
            onClick={onOpenPassport}
            className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-5 py-2.5 text-base font-semibold min-h-[44px]"
          >
            <span>Xem Hộ chiếu năng lực</span>
          </button>
        </div>
      )}

      {alreadySubmittedForTp ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-lg font-bold text-[#102A43]">
            <Lock className="w-5 h-5 text-[#16835C]" aria-hidden="true" />
            <span>Bài đánh giá {selectedTimepoint} (Bộ {activeSetId}) của {learnerAliasId} đã được khóa</span>
          </div>
          <p className="text-base text-slate-600">
            Theo quy tắc bảo toàn lịch sử đo lường, kết quả T0/T1/T2 đã chốt không bị ghi đè. Em có thể chuyển sang đợt đo khác hoặc luyện tập thêm trong Bản đồ đường quen.
          </p>
        </div>
      ) : !started ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-xl font-bold text-[#102A43]">
            Chuẩn bị làm bài đo {selectedTimepoint} – Bộ đề {activeSetId} ({setScenarios.length} tình huống)
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-base text-slate-700">
            <li>Tổng số ô chấm: 6 tình huống × 4 năng lực = 24 ô (tối đa 48 điểm).</li>
            <li>Câu đã trình bày nhưng bỏ trống khi nộp hợp lệ sẽ tính 0 điểm theo quy tắc đã công bố.</li>
            <li>Không hiển thị đáp án, gợi ý hay bước NGẤM trong khi đang làm bài đo.</li>
          </ul>
          <button
            type="button"
            onClick={() => {
              setStarted(true);
              setActiveIndex(0);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#16835C] text-white px-6 py-3 text-base font-semibold hover:bg-[#126b4b] min-h-[48px]"
          >
            <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            <span>Bắt đầu bài đo {selectedTimepoint} (Bộ {activeSetId})</span>
          </button>
        </div>
      ) : (
        currentScenario && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <div className="text-sm text-slate-500">
                  Bài đo {selectedTimepoint} · Bộ {activeSetId} · Câu{' '}
                  <strong className="font-mono-tabular text-[#102A43]">
                    {activeIndex + 1}/{setScenarios.length}
                  </strong>{' '}
                  · {currentScenario.code}
                </div>
                <h2 className="text-xl font-bold text-[#102A43] mt-1">{currentScenario.title}</h2>
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {setScenarios.map((sc, idx) => {
                  const r = getResp(sc.id);
                  const answered = Boolean(r.n3ActId && r.n3PredId);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`w-11 h-11 rounded-lg border text-sm font-semibold tabular-nums ${
                        idx === activeIndex
                          ? 'border-[#102A43] bg-[#102A43] text-white'
                          : answered
                            ? 'border-[#16835C] bg-[#16835C]/10 text-[#102A43]'
                            : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-base text-slate-700">{currentScenario.contextSummary}</p>

            {/* Diagram without answer reveals */}
            <ScenarioDiagramSVG
              scenario={currentScenario}
              selectedZoneIds={getResp(currentScenario.id).n1Zones}
              interactive={true}
              showZoneTypes={false}
              onToggleZone={(zId) => {
                const cur = getResp(currentScenario.id).n1Zones;
                updateResp(currentScenario.id, {
                  n1Zones: cur.includes(zId) ? cur.filter((id) => id !== zId) : [...cur, zId],
                });
              }}
            />

            {/* N2 Cues */}
            <div className="space-y-2.5 pt-2">
              <h3 className="text-base font-bold text-[#102A43]">
                1. Nhận diện dấu hiệu nguy cơ (không có gợi ý):
              </h3>
              {currentScenario.n2Cues.map((cue) => {
                const checked = getResp(currentScenario.id).n2Cues.includes(cue.id);
                return (
                  <label
                    key={cue.id}
                    className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer min-h-[48px]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const cur = getResp(currentScenario.id).n2Cues;
                        updateResp(currentScenario.id, {
                          n2Cues: cur.includes(cue.id)
                            ? cur.filter((id) => id !== cue.id)
                            : [...cur, cue.id],
                        });
                      }}
                      className="mt-1 h-5 w-5 accent-[#16835C] shrink-0"
                    />
                    <span className="text-base text-[#102A43]">{cue.text}</span>
                  </label>
                );
              })}
            </div>

            {/* N3 Prediction */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <h3 className="text-base font-bold text-[#102A43]">2. {currentScenario.n3PredictionPrompt}</h3>
              {currentScenario.n3PredictionOptions.map((opt, idx) => (
                <label
                  key={opt.id}
                  className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer min-h-[48px]"
                >
                  <input
                    type="radio"
                    name={`assess_pred_${currentScenario.id}`}
                    checked={getResp(currentScenario.id).n3PredId === opt.id}
                    onChange={() => updateResp(currentScenario.id, { n3PredId: opt.id })}
                    className="mt-1 h-5 w-5 accent-[#16835C] shrink-0"
                  />
                  <span className="text-base text-[#102A43]">
                    <strong>{String.fromCharCode(65 + idx)}.</strong> {opt.text}
                  </span>
                </label>
              ))}
            </div>

            {/* N3 Action Choice (Shuffled by learner+scenario seed) */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <h3 className="text-base font-bold text-[#102A43]">3. {currentScenario.n3ActionPrompt}</h3>
              {deterministicShuffleIds(
                currentScenario.n3ActionOptions.map((o) => o.id),
                `${learnerAliasId}_${selectedTimepoint}_${currentScenario.id}`
              ).map((optId, idx) => {
                const opt = currentScenario.n3ActionOptions.find((o) => o.id === optId);
                if (!opt) return null;
                return (
                  <label
                    key={opt.id}
                    className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer min-h-[48px]"
                  >
                    <input
                      type="radio"
                      name={`assess_act_${currentScenario.id}`}
                      checked={getResp(currentScenario.id).n3ActId === opt.id}
                      onChange={() => updateResp(currentScenario.id, { n3ActId: opt.id })}
                      className="mt-1 h-5 w-5 accent-[#16835C] shrink-0"
                    />
                    <span className="text-base text-[#102A43]">
                      <strong>{String.fromCharCode(65 + idx)}.</strong> {opt.text}
                    </span>
                  </label>
                );
              })}
            </div>

            {/* Open explanation (NO N4 feedback shown!) */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label
                htmlFor={`assess_exp_${currentScenario.id}`}
                className="block text-base font-bold text-[#102A43]"
              >
                4. {currentScenario.n4ReflectionPrompt}
              </label>
              <textarea
                id={`assess_exp_${currentScenario.id}`}
                rows={3}
                value={getResp(currentScenario.id).n4Explanation}
                onChange={(e) => updateResp(currentScenario.id, { n4Explanation: e.target.value })}
                placeholder="Viết giải thích ngắn gọn (nếu bỏ trống khi nộp hợp lệ sẽ tính 0 điểm theo quy tắc công bố)..."
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-base text-[#102A43]"
              />
            </div>

            {/* Navigation between 6 items */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-base font-medium text-[#102A43] disabled:opacity-40 min-h-[48px]"
              >
                Câu trước
              </button>

              {activeIndex < setScenarios.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveIndex((i) => Math.min(setScenarios.length - 1, i + 1))}
                  className="rounded-lg bg-[#102A43] text-white px-6 py-3 text-base font-semibold hover:bg-[#1a3d5f] min-h-[48px]"
                >
                  Sang câu {activeIndex + 2}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitAllSix}
                  className="rounded-lg bg-[#16835C] text-white px-6 py-3 text-base font-semibold hover:bg-[#126b4b] min-h-[48px]"
                >
                  Nộp toàn bộ 6 tình huống ({selectedTimepoint})
                </button>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
};
