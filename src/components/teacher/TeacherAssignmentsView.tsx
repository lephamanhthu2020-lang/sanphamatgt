import React, { useState } from 'react';
import { CheckCircle2, Plus, SlidersHorizontal, UserPlus } from 'lucide-react';
import type {
  AppSettings,
  AssessmentSetId,
  Assignment,
  LearnerAlias,
  ReviewSchedule,
  Scenario,
} from '../../types/domain';

interface TeacherAssignmentsViewProps {
  learnerAliases: LearnerAlias[];
  assignments: Assignment[];
  publishedPracticeScenarios: Scenario[];
  reviewSchedules: ReviewSchedule[];
  settings: AppSettings;
  onAddLearnerAlias: (aliasCode: string, gradeLabel: string) => void;
  onUpdateThreshold: (threshold: number) => void;
  onToggleSetReviewed: (setId: AssessmentSetId) => void;
  onAssignCustomReview: (learnerAliasId: string, scenarioId: string, note: string) => void;
}

export const TeacherAssignmentsView: React.FC<TeacherAssignmentsViewProps> = ({
  learnerAliases,
  assignments,
  publishedPracticeScenarios,
  reviewSchedules,
  settings,
  onAddLearnerAlias,
  onUpdateThreshold,
  onToggleSetReviewed,
  onAssignCustomReview,
}) => {
  const [newAliasCode, setNewAliasCode] = useState('');
  const [newGrade, setNewGrade] = useState('Khối 7 (Mã giả định)');
  const [aliasError, setAliasError] = useState<string | null>(null);

  const [revLearnerId, setRevLearnerId] = useState(learnerAliases[0]?.id || '');
  const [revScenarioId, setRevScenarioId] = useState(publishedPracticeScenarios[0]?.id || '');
  const [revNote, setRevNote] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleCreateAlias = (e: React.FormEvent) => {
    e.preventDefault();
    setAliasError(null);
    const clean = newAliasCode.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{4,24}$/.test(clean)) {
      setAliasError('Mã giả định chỉ gồm 4–24 ký tự chữ không dấu, số, gạch nối (ví dụ: HS-DEMO-04). Không nhập họ tên thật.');
      return;
    }
    if (learnerAliases.some((a) => a.id === clean)) {
      setAliasError(`Mã "${clean}" đã tồn tại.`);
      return;
    }
    onAddLearnerAlias(clean, newGrade.trim() || 'Khối THCS (Giả định)');
    setNewAliasCode('');
    setSavedNotice(`Đã tạo mã giả định ${clean} cùng lịch cân bằng đề T0/T1/T2 ổn định.`);
  };

  const handleManualReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revLearnerId || !revScenarioId) return;
    onAssignCustomReview(
      revLearnerId,
      revScenarioId,
      revNote.trim() || 'Giáo viên chỉ định ôn tập bổ sung.'
    );
    setRevNote('');
    setSavedNotice(`Đã giao bài ôn bổ sung cho mã ${revLearnerId}.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm text-slate-500">
          Bản thử nghiệm – dữ liệu minh họa · Lịch đo T0 / T1 / T2 &amp; Giao bài ôn
        </div>
        <h1 className="mt-1 text-2xl font-bold text-[#102A43]">Giao bài và lịch đo năng lực</h1>
        <p className="mt-1 text-base text-slate-600">
          Lịch dự kiến: <strong>T0 (Tuần 1)</strong> · <strong>T1 (Cuối tuần 4)</strong> · <strong>T2 (Tuần 6)</strong>. Phân công ổn định A→B hoặc B→A cho T0/T1 và bộ C cho T2 chỉ là <em>cân bằng thứ tự bộ đề, không phải nhóm đối chứng</em>.
        </p>
      </div>

      {savedNotice && (
        <div role="status" className="rounded-lg border border-[#16835C] bg-[#16835C]/10 px-4 py-3 text-base text-[#102A43] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-[#16835C] shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Assessment Sets A/B/C Review Sign-Off */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#102A43]">
            Rà soát 3 bộ đề đánh giá A / B / C trước khi dùng thực tế
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Cả 18 tình huống đánh giá đều tách khỏi 12 bài luyện, nhưng bản demo <strong>không khẳng định đã tương đương độ khó hoặc đã chuẩn hóa</strong>. Giáo viên cần tự rà soát từng bộ trước khi áp dụng trên lớp.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['A', 'B', 'C'] as AssessmentSetId[]).map((setId) => {
            const reviewed = settings.assessmentSetsReviewed[setId];
            return (
              <div
                key={setId}
                className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-[#102A43]">Bộ đề {setId} (6 tình huống mới)</div>
                  <div className="text-xs text-slate-600 mt-1">
                    {setId === 'C'
                      ? 'Dùng cho đợt đo ghi nhớ T2 (Tuần 6).'
                      : 'Dùng cân bằng thứ tự A↔B cho T0 và T1.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSetReviewed(setId)}
                  className={`w-full rounded-lg px-3 py-2 text-sm font-semibold min-h-[44px] ${
                    reviewed
                      ? 'bg-[#16835C] text-white'
                      : 'border border-slate-300 bg-white text-[#102A43] hover:bg-slate-100'
                  }`}
                >
                  {reviewed ? 'Đã rà soát (Demo)' : 'Đánh dấu đã rà soát'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Learner Aliases & Stable A->B / B->A Schedule */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#102A43]">
              Danh sách mã người học giả định &amp; phân công đề ổn định
            </h2>
            <p className="text-sm text-slate-600">
              Bản demo chỉ dùng mã giả định — không nhập họ tên thật, ngày sinh, số điện thoại hay địa chỉ học sinh.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateAlias} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label htmlFor="new-alias" className="block text-sm font-medium text-[#102A43] mb-1">
              Thêm mã giả định mới
            </label>
            <input
              id="new-alias"
              type="text"
              value={newAliasCode}
              onChange={(e) => setNewAliasCode(e.target.value)}
              placeholder="Ví dụ: HS-DEMO-04"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
            />
          </div>
          <div>
            <label htmlFor="new-grade" className="block text-sm font-medium text-[#102A43] mb-1">
              Nhóm lớp giả định
            </label>
            <input
              id="new-grade"
              type="text"
              value={newGrade}
              onChange={(e) => setNewGrade(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#102A43] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#1a3d5f] min-h-[44px]"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Thêm mã giả định</span>
          </button>
        </form>

        {aliasError && <p className="text-sm text-red-700">{aliasError}</p>}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Mã giả định</th>
                <th className="py-2.5 pr-4 font-semibold">Khối/nhóm</th>
                <th className="py-2.5 pr-4 font-semibold">T0 (Tuần 1)</th>
                <th className="py-2.5 pr-4 font-semibold">T1 (Cuối tuần 4)</th>
                <th className="py-2.5 font-semibold">T2 (Tuần 6)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {learnerAliases.map((alias) => {
                const assign = assignments.find((a) => a.learnerAliasId === alias.id);
                return (
                  <tr key={alias.id}>
                    <td className="py-3 pr-4 font-mono-tabular font-bold text-[#102A43]">
                      {alias.aliasCode}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{alias.gradeLabel}</td>
                    <td className="py-3 pr-4 font-medium">Bộ {assign?.t0Set || 'A'}</td>
                    <td className="py-3 pr-4 font-medium">Bộ {assign?.t1Set || 'B'}</td>
                    <td className="py-3 font-medium">Bộ {assign?.t2Set || 'C'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transparent Review Rule Settings & Teacher Override */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2 font-bold text-lg text-[#102A43]">
            <SlidersHorizontal className="w-5 h-5 text-[#16835C]" aria-hidden="true" />
            <span>Ngưỡng đề xuất ôn tập (giáo viên điều chỉnh)</span>
          </div>
          <p className="text-sm text-slate-600">
            Mặc định hệ thống gợi ý ôn nếu điểm tổng dưới <strong>75/100</strong> hoặc có lựa chọn <strong>0 điểm</strong>. Đây là quy tắc minh bạch đề xuất, giáo viên có thể thay đổi ngưỡng phù hợp lớp học:
          </p>
          <div className="flex items-center gap-4">
            <label htmlFor="review-threshold-range" className="text-sm font-semibold text-[#102A43] whitespace-nowrap">
              Ngưỡng điểm: <span className="font-mono-tabular text-lg">{settings.reviewThresholdScore}/100</span>
            </label>
            <input
              id="review-threshold-range"
              type="range"
              min={50}
              max={95}
              step={5}
              value={settings.reviewThresholdScore}
              onChange={(e) => onUpdateThreshold(Number(e.target.value))}
              className="flex-1 accent-[#16835C]"
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-lg font-bold text-[#102A43]">Giáo viên giao / đổi bài ôn thủ công</h2>
          <form onSubmit={handleManualReviewSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="rev-learner" className="block text-sm font-medium text-[#102A43] mb-1">
                  Mã người học
                </label>
                <select
                  id="rev-learner"
                  value={revLearnerId}
                  onChange={(e) => setRevLearnerId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm min-h-[44px]"
                >
                  {learnerAliases.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.aliasCode}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rev-scenario" className="block text-sm font-medium text-[#102A43] mb-1">
                  Tình huống giao ôn
                </label>
                <select
                  id="rev-scenario"
                  value={revScenarioId}
                  onChange={(e) => setRevScenarioId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm min-h-[44px]"
                >
                  {publishedPracticeScenarios.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.code} – {sc.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="rev-note" className="block text-sm font-medium text-[#102A43] mb-1">
                Lý do / ghi chú của giáo viên
              </label>
              <input
                id="rev-note"
                type="text"
                value={revNote}
                onChange={(e) => setRevNote(e.target.value)}
                placeholder="Ví dụ: Ôn lại kỹ năng quan sát vùng khuất trước giờ tan trường..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#16835C] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#126b4b] min-h-[44px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Giao bài ôn cho học sinh</span>
            </button>
          </form>

          {reviewSchedules.length > 0 && (
            <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
              Đang có <strong>{reviewSchedules.length}</strong> bài ôn do giáo viên chỉ định thủ công.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
