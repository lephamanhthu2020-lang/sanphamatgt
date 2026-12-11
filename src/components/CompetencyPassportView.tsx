import React, { useMemo } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ClipboardList,
  RefreshCw,
} from 'lucide-react';
import {
  COMPETENCY_ORDER,
  computeAssessmentSummary,
  generateTransparentReviewSchedules,
} from '../engine/scoring';
import {
  COMPETENCY_LABELS,
  type AssessmentScore,
  type AssessmentTimepoint,
  type Assignment,
  type Attempt,
  type ReviewSchedule,
  type Scenario,
} from '../types/domain';

interface CompetencyPassportViewProps {
  learnerAliasId: string;
  assignment: Assignment;
  scenarios: Scenario[];
  attempts: Attempt[];
  scores: AssessmentScore[];
  customReviewSchedules: ReviewSchedule[];
  reviewThreshold: number;
  onStartScenario: (scenarioId: string, mode?: 'practice' | 'review') => void;
  onOpenAssessment: () => void;
}

export const CompetencyPassportView: React.FC<CompetencyPassportViewProps> = ({
  learnerAliasId,
  assignment,
  scenarios,
  attempts,
  scores,
  customReviewSchedules,
  reviewThreshold,
  onStartScenario,
  onOpenAssessment,
}) => {
  const learnerAttempts = useMemo(
    () => attempts.filter((a) => a.learnerAliasId === learnerAliasId),
    [attempts, learnerAliasId]
  );

  const learnerScores = useMemo(
    () => scores.filter((s) => s.learnerAliasId === learnerAliasId),
    [scores, learnerAliasId]
  );

  const publishedPractice = useMemo(
    () => scenarios.filter((s) => s.pool === 'practice' && s.status === 'published'),
    [scenarios]
  );

  // Aggregate 4 competencies strictly from actual scored records (no fabricated averages!)
  const competencyStats = useMemo(() => {
    return COMPETENCY_ORDER.map((comp) => {
      let validCount = 0;
      let level2Count = 0;
      let pendingCount = 0;
      let missingCount = 0;
      let sum = 0;

      for (const sc of learnerScores) {
        const cell = sc.cells[comp];
        if (!cell || cell.kind === 'missing') {
          missingCount += 1;
        } else if (cell.kind === 'pending') {
          pendingCount += 1;
        } else {
          validCount += 1;
          sum += cell.value;
          if (cell.value === 2) level2Count += 1;
        }
      }

      const level2Rate =
        validCount > 0 ? Math.round((level2Count / validCount) * 1000) / 10 : null;

      return {
        key: comp,
        label: COMPETENCY_LABELS[comp],
        validCount,
        level2Count,
        pendingCount,
        missingCount,
        avgOutOf2: validCount > 0 ? Math.round((sum / validCount) * 100) / 100 : null,
        level2Rate,
      };
    });
  }, [learnerScores]);

  const pendingTeacherItems = useMemo(
    () =>
      learnerScores.filter((s) =>
        COMPETENCY_ORDER.some((c) => s.cells[c]?.kind === 'pending')
      ),
    [learnerScores]
  );

  const reviewRecommendations = useMemo(() => {
    const autoRules = generateTransparentReviewSchedules(
      learnerAliasId,
      learnerScores,
      publishedPractice,
      reviewThreshold
    );
    const teacherAssigned = customReviewSchedules.filter(
      (r) => r.learnerAliasId === learnerAliasId && r.status === 'pending'
    );
    const byKey = new Map<string, ReviewSchedule>();
    for (const r of [...teacherAssigned, ...autoRules]) {
      byKey.set(`${r.scenarioId}_${r.targetStep || ''}`, r);
    }
    return Array.from(byKey.values());
  }, [learnerAliasId, learnerScores, publishedPractice, reviewThreshold, customReviewSchedules]);

  const assessmentSummaries = useMemo(() => {
    const tps: AssessmentTimepoint[] = ['T0', 'T1', 'T2'];
    return tps.map((tp) => {
      const tpScores = learnerScores.filter(
        (s) => s.mode === 'assessment' && s.assessmentTimepoint === tp
      );
      return computeAssessmentSummary(learnerAliasId, tp, tpScores, reviewThreshold);
    });
  }, [learnerAliasId, learnerScores, reviewThreshold]);

  const practiceHistory = useMemo(
    () =>
      learnerAttempts
        .filter((a) => a.mode !== 'assessment')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [learnerAttempts]
  );

  const getScenarioById = (id: string) => scenarios.find((s) => s.id === id);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-sm text-slate-500">
            Bản thử nghiệm – dữ liệu minh họa · Mã người học giả định:{' '}
            <strong className="font-mono-tabular text-[#102A43]">{learnerAliasId}</strong>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#102A43]">
            Hộ chiếu năng lực ATGT 5N
          </h1>
          <p className="mt-1 text-base text-slate-600 max-w-3xl">
            Theo dõi 4 năng lực cốt lõi, bài chờ giáo viên chấm, lịch sử lần đầu tách biệt lần luyện lại và gợi ý bài ôn theo quy tắc minh bạch. Không có bảng xếp hạng công khai và không thay thế giấy chứng nhận an toàn.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAssessment}
          className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#1a3d5f] min-h-[44px] self-start md:self-auto whitespace-nowrap"
        >
          <ClipboardList className="w-4 h-4" aria-hidden="true" />
          <span>Mở đợt đo T0 / T1 / T2</span>
        </button>
      </div>

      {/* 4 Competencies Summary */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#102A43]">Bốn năng lực cốt lõi (Rubric 0–1–2)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {competencyStats.map((stat) => (
            <div
              key={stat.key}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-2"
            >
              <div className="text-sm font-semibold text-slate-500">{stat.label}</div>
              {stat.validCount === 0 ? (
                <div className="text-lg font-bold text-slate-400">Chưa đủ dữ liệu</div>
              ) : (
                <div className="space-y-1">
                  <div className="text-2xl font-bold text-[#102A43] font-mono-tabular">
                    {stat.level2Rate}%{' '}
                    <span className="text-xs font-normal text-slate-500">mục đạt mức 2</span>
                  </div>
                  <div className="text-sm text-slate-600 tabular-nums">
                    Đạt mức 2: {stat.level2Count}/{stat.validCount} ô hợp lệ
                  </div>
                </div>
              )}
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 space-y-0.5 tabular-nums">
                <div>Chờ giáo viên chấm: {stat.pendingCount} mục</div>
                {stat.missingCount > 0 && <div>Thiếu dữ liệu: {stat.missingCount} mục</div>}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Rule-Based Review Recommendations */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#102A43]">
              Kỹ năng cần ôn &amp; bài ôn gợi ý (Quy tắc minh bạch)
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Gợi ý theo quy tắc công khai (ngưỡng đề xuất &lt; {reviewThreshold}/100 hoặc có lựa chọn 0 điểm; giáo viên có thể đổi bài). Không phải AI tư vấn trực tiếp.
            </p>
          </div>
        </div>

        {reviewRecommendations.length === 0 ? (
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-base text-slate-600">
            {learnerScores.length === 0
              ? 'Chưa có bài làm để đề xuất bài ôn. Hãy hoàn thành bài mẫu TH-01 từ Bản đồ đường quen.'
              : 'Hiện chưa có mục nào kích hoạt quy tắc ôn tập bắt buộc. Em vẫn có thể chọn bất kỳ tình huống nào trên Bản đồ đường quen để luyện thêm.'}
          </div>
        ) : (
          <div className="space-y-3">
            {reviewRecommendations.map((rec) => {
              const sc = getScenarioById(rec.scenarioId);
              if (!sc) return null;
              return (
                <div
                  key={rec.id}
                  className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-base text-[#102A43]">
                      {sc.code}: {sc.title}
                    </div>
                    <p className="text-sm text-slate-700">{rec.reasonRule}</p>
                    {rec.teacherOverrideNote && (
                      <p className="text-xs text-[#16835C] font-medium">
                        Ghi chú giáo viên: {rec.teacherOverrideNote}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartScenario(sc.id, 'review')}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#16835C] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#126b4b] min-h-[44px] whitespace-nowrap shrink-0"
                  >
                    <span>Mở bài ôn phù hợp</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Measurement Schedule T0 / T1 / T2 */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[#102A43]">Kết quả các đợt đo T0 – T1 – T2</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Phân công cân bằng thứ tự đề của {learnerAliasId}: T0 ({assignment.t0Set}) → T1 ({assignment.t1Set}) → T2 ({assignment.t2Set}). Chỉ quy đổi S = tổng điểm / 48 × 100 khi đủ 24/24 ô chấm hợp lệ.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {assessmentSummaries.map((sum) => {
            const assignedSet =
              sum.timepoint === 'T0'
                ? assignment.t0Set
                : sum.timepoint === 'T1'
                  ? assignment.t1Set
                  : assignment.t2Set;
            return (
              <div
                key={sum.timepoint}
                className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#102A43]">
                    Đợt {sum.timepoint} · Bộ {assignedSet}
                  </span>
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {sum.validCellCount}/24 ô hợp lệ
                  </span>
                </div>
                {sum.scaledScore100 !== null ? (
                  <div className="text-2xl font-bold text-[#16835C] font-mono-tabular">
                    {sum.scaledScore100}/100{' '}
                    <span className="text-xs font-normal text-slate-600">({sum.totalPoints}/48 điểm)</span>
                  </div>
                ) : (
                  <div className="text-sm font-medium text-slate-500">Chưa quy đổi điểm tổng</div>
                )}
                <p className="text-xs text-slate-600">{sum.statusMessage}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pending Teacher Grading & Attempt History (First vs Retry separated) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-lg font-bold text-[#102A43]">
            Mục đang chờ giáo viên chấm ({pendingTeacherItems.length})
          </h2>
          {pendingTeacherItems.length === 0 ? (
            <p className="text-sm text-slate-600">
              Không có bài giải thích tự do nào đang chờ chấm cho mã {learnerAliasId}.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendingTeacherItems.map((item) => {
                const sc = getScenarioById(item.scenarioId);
                return (
                  <li key={item.id} className="py-3 text-sm space-y-1">
                    <div className="font-semibold text-[#102A43]">
                      {item.scenarioCode} – {sc?.title || item.scenarioId}
                    </div>
                    <div className="text-slate-600 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                      <span>Phần Giải thích (N4) đang chờ giáo viên chấm theo rubric 0–1–2.</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-lg font-bold text-[#102A43]">
            Lịch sử bài luyện (tách riêng lần đầu &amp; lần luyện lại)
          </h2>
          {practiceHistory.length === 0 ? (
            <p className="text-sm text-slate-600">
              Chưa có lượt luyện tập nào. Hãy mở Bản đồ đường quen và bắt đầu tình huống TH-01.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Tình huống</th>
                    <th className="py-2 pr-3 font-medium">Loại lượt</th>
                    <th className="py-2 pr-3 font-medium">Trạng thái</th>
                    <th className="py-2 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {practiceHistory.map((att) => {
                    const sc = getScenarioById(att.scenarioId);
                    const score = learnerScores.find((s) => s.attemptId === att.id);
                    const choiceScore =
                      score?.cells.luaChon.kind === 'scored' ? `${score.cells.luaChon.value}/2` : '—';
                    return (
                      <tr key={att.id}>
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-[#102A43]">
                            {att.scenarioCode} (v{att.contentVersion})
                          </div>
                          <div className="text-xs text-slate-500">{sc?.title}</div>
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          {att.isFirstAttempt ? (
                            <span className="font-medium text-[#102A43]">Lần đầu</span>
                          ) : (
                            <span className="text-slate-600">Luyện lại #{att.attemptNumber}</span>
                          )}
                        </td>
                        <td className="py-3 pr-3">
                          {att.status === 'submitted' ? (
                            <div className="inline-flex items-center gap-1 text-[#16835C] font-medium">
                              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Đã nộp · Lựa chọn {choiceScore}</span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 text-amber-700 font-medium">
                              <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Đang dở (Bước N{att.currentStep})</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onStartScenario(att.scenarioId, 'review')}
                            className="inline-flex items-center gap-1 text-sm font-medium text-[#102A43] hover:text-[#16835C] min-h-[40px] px-2"
                          >
                            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{att.status === 'in_progress' ? 'Tiếp tục' : 'Luyện lại'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <p className="text-xs text-slate-500">
        Ghi chú: Kết quả phản ánh bài học/mô phỏng; chưa chứng minh giảm số vụ tai nạn và không phải chứng nhận đủ điều kiện điều khiển phương tiện.
      </p>
    </div>
  );
};
