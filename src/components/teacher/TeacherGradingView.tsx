import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Flag, Scale } from 'lucide-react';
import { COMPETENCY_ORDER } from '../../engine/scoring';
import {
  COMPETENCY_LABELS,
  type AssessmentScore,
  type Attempt,
  type CellScoreState,
  type CompetencyKey,
  type RubricScoreValue,
  type Scenario,
} from '../../types/domain';

interface TeacherGradingViewProps {
  attempts: Attempt[];
  scores: AssessmentScore[];
  scenarios: Scenario[];
  onUpdateScore: (updated: AssessmentScore) => void;
}

export const TeacherGradingView: React.FC<TeacherGradingViewProps> = ({
  attempts,
  scores,
  scenarios,
  onUpdateScore,
}) => {
  const [filterPendingOnly, setFilterPendingOnly] = useState(true);
  const [selectedScoreId, setSelectedScoreId] = useState<string | null>(null);
  const [graderName, setGraderName] = useState('Giáo viên chấm 1 (Demo)');
  const [adjustmentReason, setAdjustmentReason] = useState('Đối chiếu trực tiếp rubric 0–1–2 của tình huống.');
  const [secondGraderName, setSecondGraderName] = useState('Giáo viên chấm độc lập 2 (Demo)');
  const [secondGraderNote, setSecondGraderNote] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const filteredScores = useMemo(() => {
    const list = filterPendingOnly
      ? scores.filter((s) =>
          COMPETENCY_ORDER.some((c) => s.cells[c]?.kind === 'pending')
        )
      : scores;
    return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [scores, filterPendingOnly]);

  const activeScore =
    filteredScores.find((s) => s.id === selectedScoreId) ||
    scores.find((s) => s.id === selectedScoreId) ||
    filteredScores[0] ||
    null;

  const activeAttempt = activeScore
    ? attempts.find((a) => a.id === activeScore.attemptId) || null
    : null;
  const activeScenario = activeScore
    ? scenarios.find((s) => s.id === activeScore.scenarioId) || null
    : null;

  const flaggedCount = scores.filter((s) => s.flaggedForSecondGrading).length;
  const flaggedPercent =
    scores.length > 0 ? Math.round((flaggedCount / scores.length) * 1000) / 10 : 0;

  const handleSetCellScore = (
    comp: CompetencyKey,
    nextKind: 'scored' | 'missing',
    val?: RubricScoreValue
  ) => {
    if (!activeScore) return;
    const now = new Date().toISOString();
    const cell: CellScoreState =
      nextKind === 'missing'
        ? {
            kind: 'missing',
            reason: adjustmentReason.trim() || 'Thiếu dữ liệu / lỗi tải (không đổi thành 0)',
          }
        : {
            kind: 'scored',
            value: val ?? 0,
            source: 'teacher',
            graderName: graderName.trim() || 'Giáo viên (Demo)',
            reason: adjustmentReason.trim() || 'Chấm theo rubric 0–1–2',
            updatedAt: now,
          };

    onUpdateScore({
      ...activeScore,
      cells: {
        ...activeScore.cells,
        [comp]: cell,
      },
      updatedAt: now,
    });
    setSavedNotice(`Đã cập nhật điểm năng lực "${COMPETENCY_LABELS[comp]}" cho ${activeScore.learnerAliasId}.`);
    setTimeout(() => setSavedNotice(null), 2600);
  };

  const handleToggleSecondGradingFlag = () => {
    if (!activeScore) return;
    onUpdateScore({
      ...activeScore,
      flaggedForSecondGrading: !activeScore.flaggedForSecondGrading,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSetSecondGraderCell = (comp: CompetencyKey, val: RubricScoreValue) => {
    if (!activeScore) return;
    onUpdateScore({
      ...activeScore,
      flaggedForSecondGrading: true,
      secondGraderName: secondGraderName.trim() || 'Giáo viên chấm độc lập 2',
      secondGraderNote: secondGraderNote.trim(),
      secondGradedAt: new Date().toISOString(),
      secondGraderCells: {
        ...(activeScore.secondGraderCells || {}),
        [comp]: val,
      },
      reconciled: false,
      updatedAt: new Date().toISOString(),
    });
    setSavedNotice(`Đã ghi nhận điểm chấm độc lập lần hai cho "${COMPETENCY_LABELS[comp]}" (chưa tự hợp nhất).`);
  };

  const handleReconcile = () => {
    if (!activeScore) return;
    onUpdateScore({
      ...activeScore,
      reconciled: true,
      reconciledBy: `${graderName} & ${activeScore.secondGraderName || secondGraderName}`,
      reconciledAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setSavedNotice('Đã đánh dấu thống nhất kết quả giữa hai lượt chấm độc lập.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-sm text-slate-500">
            Bản thử nghiệm – dữ liệu minh họa · Chấm theo Rubric 0–1–2 &amp; Chấm độc lập lần hai
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#102A43]">Chấm bài &amp; Đối soát Rubric</h1>
          <p className="mt-1 text-base text-slate-600">
            Phần diễn đạt tự do ở N4 luôn chờ giáo viên chấm theo rubric 0–1–2. Tỷ lệ bài đánh dấu chấm độc lập lần hai hiện tại:{' '}
            <strong className="font-mono-tabular text-[#102A43]">
              {flaggedCount}/{scores.length} ({flaggedPercent}%)
            </strong>{' '}
            (mục tiêu dự kiến tối thiểu 20%; không tự sinh điểm lần hai).
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102A43] bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 min-h-[44px] cursor-pointer self-start md:self-auto">
          <input
            type="checkbox"
            checked={filterPendingOnly}
            onChange={(e) => setFilterPendingOnly(e.target.checked)}
            className="h-4 w-4 accent-[#16835C]"
          />
          <span>Chỉ hiện bài còn mục chờ chấm</span>
        </label>
      </div>

      {savedNotice && (
        <div role="status" className="rounded-lg border border-[#16835C] bg-[#16835C]/10 px-4 py-3 text-base text-[#102A43] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-[#16835C] shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      {scores.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <ClipboardCheck className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-lg font-semibold text-[#102A43]">Chưa có bài nộp nào để chấm</p>
          <p className="text-base text-slate-600">
            Khi học sinh hoàn thành bài học 5N (ví dụ TH-01) hoặc bài đo T0/T1/T2, phần giải thích tự do sẽ xuất hiện tại đây để giáo viên chấm theo rubric 0–1–2.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Submission Queue */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-sm font-semibold text-[#102A43]">
              Danh sách bài chấm ({filteredScores.length})
            </div>
            {filteredScores.length === 0 ? (
              <div className="p-5 text-sm text-slate-600">
                Tất cả bài hiện có đã được chấm xong. Bỏ tích “Chỉ hiện bài còn mục chờ chấm” để xem toàn bộ.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                {filteredScores.map((sc) => {
                  const hasPending = COMPETENCY_ORDER.some((c) => sc.cells[c]?.kind === 'pending');
                  const selected = activeScore?.id === sc.id;
                  return (
                    <li key={sc.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedScoreId(sc.id)}
                        className={`w-full text-left px-4 py-3.5 transition-colors min-h-[56px] ${
                          selected ? 'bg-[#102A43]/8' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular font-bold text-sm text-[#102A43]">
                            {sc.learnerAliasId} · {sc.scenarioCode}
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              hasPending ? 'text-amber-700' : 'text-[#16835C]'
                            }`}
                          >
                            {hasPending ? 'Chờ chấm' : 'Đã chấm'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-2">
                          <span>
                            {sc.mode === 'assessment'
                              ? `Đo ${sc.assessmentTimepoint} (Bộ ${sc.assessmentSetId})`
                              : 'Luyện tập 5N'}
                          </span>
                          {sc.flaggedForSecondGrading && (
                            <span className="text-[#102A43] font-medium">· Chấm độc lập lần 2</span>
                          )}
                          {sc.isDemoFixture && <span className="text-amber-700">· Fixture</span>}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Grading Workspace */}
          {activeScore && activeScenario && (
            <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-sm text-slate-500">
                    Mã người học: <strong className="font-mono-tabular text-[#102A43]">{activeScore.learnerAliasId}</strong> ·{' '}
                    {activeScenario.code} (v{activeScore.contentVersion})
                  </div>
                  <h2 className="text-xl font-bold text-[#102A43] mt-0.5">{activeScenario.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={handleToggleSecondGradingFlag}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium min-h-[44px] ${
                    activeScore.flaggedForSecondGrading
                      ? 'bg-[#F5B942] text-[#102A43] font-semibold'
                      : 'border border-slate-300 bg-white text-[#102A43] hover:bg-slate-50'
                  }`}
                >
                  <Flag className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {activeScore.flaggedForSecondGrading
                      ? 'Đã đánh dấu chấm lần 2'
                      : 'Đánh dấu chấm độc lập lần 2'}
                  </span>
                </button>
              </div>

              {/* Learner's Submitted Answers */}
              {activeAttempt && (
                <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5 text-sm">
                  <div className="font-bold text-[#102A43]">Bài làm của {activeAttempt.learnerAliasId}:</div>
                  <div>
                    <strong>N3 – Phương án đã chọn:</strong>{' '}
                    {activeScenario.n3ActionOptions.find(
                      (o) => o.id === activeAttempt.answers.n3ActionOptionId
                    )?.text || 'Chưa chọn (bỏ trống)'}
                  </div>
                  {activeAttempt.answers.n3ConditionNote && (
                    <div>
                      <strong>Điều kiện thực hiện (N3):</strong> {activeAttempt.answers.n3ConditionNote}
                    </div>
                  )}
                  <div className="rounded-md bg-white border border-slate-200 p-3">
                    <div className="text-xs font-semibold text-slate-500 mb-1">
                      N4 – Diễn đạt bằng lời của học sinh (Chấm theo Rubric 0–1–2):
                    </div>
                    <p className="text-base text-[#102A43] whitespace-pre-wrap">
                      {activeAttempt.answers.n4OwnWordsReflection?.trim() ||
                        '(Học sinh bỏ trống phần giải thích)'}
                    </p>
                  </div>
                </div>
              )}

              {/* Grader Identity & Adjustment Reason */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="grader-name" className="block text-sm font-semibold text-[#102A43] mb-1">
                    Người chấm (lưu vào bản ghi)
                  </label>
                  <input
                    id="grader-name"
                    type="text"
                    value={graderName}
                    onChange={(e) => setGraderName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
                  />
                </div>
                <div>
                  <label htmlFor="grader-reason" className="block text-sm font-semibold text-[#102A43] mb-1">
                    Lý do chấm / điều chỉnh
                  </label>
                  <input
                    id="grader-reason"
                    type="text"
                    value={adjustmentReason}
                    onChange={(e) => setAdjustmentReason(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
                  />
                </div>
              </div>

              {/* 4 Competency Rubric Rows */}
              <div className="space-y-4">
                {COMPETENCY_ORDER.map((comp) => {
                  const cell = activeScore.cells[comp];
                  const rubric = activeScenario.rubrics.find((r) => r.competency === comp);
                  return (
                    <div key={comp} className="rounded-lg border border-slate-200 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-base text-[#102A43]">
                          {COMPETENCY_LABELS[comp]}
                        </div>
                        <div className="text-sm font-mono-tabular">
                          {cell.kind === 'scored' ? (
                            <span className="font-bold text-[#16835C]">
                              Điểm hiện tại: {cell.value}/2 ({cell.source === 'auto' ? 'Tự động câu đóng' : `GV: ${cell.graderName}`})
                            </span>
                          ) : cell.kind === 'pending' ? (
                            <span className="font-semibold text-amber-700">Đang chờ chấm</span>
                          ) : (
                            <span className="font-semibold text-red-700">Thiếu dữ liệu (không đổi thành 0)</span>
                          )}
                        </div>
                      </div>

                      {rubric && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg">
                          <div>
                            <strong className="text-[#102A43]">Mức 0:</strong> {rubric.level0}
                          </div>
                          <div>
                            <strong className="text-[#102A43]">Mức 1:</strong> {rubric.level1}
                          </div>
                          <div>
                            <strong className="text-[#102A43]">Mức 2:</strong> {rubric.level2}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {([0, 1, 2] as RubricScoreValue[]).map((val) => {
                          const isSelected = cell.kind === 'scored' && cell.value === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => handleSetCellScore(comp, 'scored', val)}
                              className={`px-4 py-2 rounded-lg border text-sm font-semibold min-h-[44px] ${
                                isSelected
                                  ? 'border-[#16835C] bg-[#16835C] text-white'
                                  : 'border-slate-300 bg-white text-[#102A43] hover:bg-slate-50'
                              }`}
                            >
                              Chấm mức {val}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => handleSetCellScore(comp, 'missing')}
                          className={`px-3.5 py-2 rounded-lg border text-sm font-medium min-h-[44px] ${
                            cell.kind === 'missing'
                              ? 'border-red-700 bg-red-700 text-white'
                              : 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
                          }`}
                        >
                          Ghi Thiếu / Lỗi tải
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Second Independent Grader Panel */}
              {activeScore.flaggedForSecondGrading && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/60 p-5 space-y-4">
                  <div className="flex items-center gap-2 font-bold text-base text-[#102A43]">
                    <Scale className="w-5 h-5 text-amber-700" aria-hidden="true" />
                    <span>Chấm độc lập lần hai (lưu riêng trước khi thống nhất)</span>
                  </div>
                  <p className="text-sm text-slate-700">
                    Hệ thống không tự tạo điểm thứ hai. Giáo viên chấm độc lập nhập riêng từng mức 0–1–2 dưới đây để đối chiếu trước khi xác nhận thống nhất.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="second-grader" className="block text-xs font-semibold text-[#102A43] mb-1">
                        Người chấm độc lập lần hai
                      </label>
                      <input
                        id="second-grader"
                        type="text"
                        value={secondGraderName}
                        onChange={(e) => setSecondGraderName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label htmlFor="second-note" className="block text-xs font-semibold text-[#102A43] mb-1">
                        Ghi chú đối chiếu
                      </label>
                      <input
                        id="second-note"
                        type="text"
                        value={secondGraderNote}
                        onChange={(e) => setSecondGraderNote(e.target.value)}
                        placeholder="Nhận xét độc lập..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm min-h-[44px]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {COMPETENCY_ORDER.map((comp) => {
                      const secondVal = activeScore.secondGraderCells?.[comp];
                      return (
                        <div key={comp} className="rounded-lg bg-white border border-slate-200 p-3 space-y-2">
                          <div className="text-xs font-semibold text-[#102A43]">
                            {COMPETENCY_LABELS[comp]} (Lần 2: {secondVal !== undefined ? `${secondVal}/2` : 'Chưa nhập'})
                          </div>
                          <div className="flex gap-1.5">
                            {([0, 1, 2] as RubricScoreValue[]).map((v) => (
                              <button
                                key={v}
                                type="button"
                                onClick={() => handleSetSecondGraderCell(comp, v)}
                                className={`flex-1 py-1.5 rounded border text-xs font-semibold min-h-[40px] ${
                                  secondVal === v
                                    ? 'border-[#102A43] bg-[#102A43] text-white'
                                    : 'border-slate-300 bg-white text-[#102A43]'
                                }`}
                              >
                                {v}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <span className="text-xs text-slate-600">
                      {activeScore.reconciled
                        ? `Đã thống nhất bởi: ${activeScore.reconciledBy}`
                        : 'Chưa đánh dấu thống nhất giữa hai lượt chấm.'}
                    </span>
                    <button
                      type="button"
                      onClick={handleReconcile}
                      className="rounded-lg bg-[#102A43] text-white px-4 py-2 text-sm font-semibold hover:bg-[#1a3d5f] min-h-[44px]"
                    >
                      Xác nhận đã thống nhất kết quả
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
