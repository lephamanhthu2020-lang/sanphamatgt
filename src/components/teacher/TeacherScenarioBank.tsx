import React, { useMemo, useState } from 'react';
import {
  Ban,
  Edit3,
  FileText,
  MonitorPlay,
  Printer,
  Search,
} from 'lucide-react';
import {
  HAZARD_TYPE_LABELS,
  LEVEL_LABELS,
  STATUS_LABELS,
  type ContentStatus,
  type Scenario,
} from '../../types/domain';

interface TeacherScenarioBankProps {
  scenarios: Scenario[];
  onEditScenario: (scenarioId: string) => void;
  onRevokeScenario: (scenarioId: string, reason: string) => void;
  onOpenPresentation: (scenario: Scenario) => void;
  onOpenPrintSheet: (scenario: Scenario) => void;
}

export const TeacherScenarioBank: React.FC<TeacherScenarioBankProps> = ({
  scenarios,
  onEditScenario,
  onRevokeScenario,
  onOpenPresentation,
  onOpenPrintSheet,
}) => {
  const [poolFilter, setPoolFilter] = useState<'all' | 'practice' | 'assessment'>('all');
  const [statusFilter, setStatusFilter] = useState<ContentStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (poolFilter === 'practice' && sc.pool !== 'practice') return false;
      if (poolFilter === 'assessment' && sc.pool === 'practice') return false;
      if (statusFilter !== 'all' && sc.status !== statusFilter) return false;
      if (q) {
        const hay = `${sc.code} ${sc.title} ${HAZARD_TYPE_LABELS[sc.hazardType]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scenarios, poolFilter, statusFilter, query]);

  const practiceCount = scenarios.filter((s) => s.pool === 'practice').length;
  const assessmentCount = scenarios.filter((s) => s.pool !== 'practice').length;

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm text-slate-500">
          Bản thử nghiệm – dữ liệu minh họa · Khu vực giáo viên
        </div>
        <h1 className="mt-1 text-2xl font-bold text-[#102A43]">Ngân hàng tình huống 5N</h1>
        <p className="mt-1 text-base text-slate-600">
          Quản lý tập trung <strong className="tabular-nums">{practiceCount}</strong> tình huống luyện tập và{' '}
          <strong className="tabular-nums">{assessmentCount}</strong> tình huống đo năng lực (bộ A/B/C tách biệt). Hỗ trợ trình chiếu lớp học và in phiếu giấy 5N.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2">
          <label htmlFor="teacher-bank-search" className="block text-sm font-medium text-[#102A43] mb-1">
            Tìm theo mã hoặc tiêu đề
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="teacher-bank-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ví dụ: TH-01, DG-A1, giao lộ..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-base min-h-[44px]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="teacher-pool-filter" className="block text-sm font-medium text-[#102A43] mb-1">
            Nhóm kho học liệu
          </label>
          <select
            id="teacher-pool-filter"
            value={poolFilter}
            onChange={(e) => setPoolFilter(e.target.value as 'all' | 'practice' | 'assessment')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base min-h-[44px]"
          >
            <option value="all">Tất cả ({scenarios.length})</option>
            <option value="practice">12 bài luyện tập ({practiceCount})</option>
            <option value="assessment">18 bài đánh giá A/B/C ({assessmentCount})</option>
          </select>
        </div>

        <div>
          <label htmlFor="teacher-status-filter" className="block text-sm font-medium text-[#102A43] mb-1">
            Trạng thái kiểm duyệt
          </label>
          <select
            id="teacher-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ContentStatus | 'all')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base min-h-[44px]"
          >
            <option value="all">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Scenario List Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-3 px-4 font-semibold">Mã &amp; Tiêu đề</th>
                <th className="py-3 px-4 font-semibold">Kho / Nhóm nguy cơ</th>
                <th className="py-3 px-4 font-semibold">Trạng thái &amp; Phiên bản</th>
                <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((sc) => (
                <tr key={sc.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 align-top">
                    <div className="font-mono-tabular font-bold text-[#102A43]">
                      {sc.code} · {sc.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{sc.originLabel}</div>
                    {sc.revocationReason && (
                      <div className="text-xs text-red-700 mt-1">
                        Lý do thu hồi: {sc.revocationReason}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 align-top text-slate-700">
                    <div className="font-medium">
                      {sc.pool === 'practice'
                        ? 'Bài luyện tập'
                        : `Đánh giá ${sc.pool.replace('assessment_', 'Bộ ')}`}
                    </div>
                    <div className="text-xs text-slate-500">
                      {HAZARD_TYPE_LABELS[sc.hazardType]} · {LEVEL_LABELS[sc.level]}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 align-top">
                    <div
                      className={`font-semibold ${
                        sc.status === 'published'
                          ? 'text-[#16835C]'
                          : sc.status === 'revoked'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {STATUS_LABELS[sc.status]}
                    </div>
                    <div className="text-xs text-slate-500 font-mono-tabular">
                      v{sc.version} · Rà soát: {sc.reviewedDate || 'Chưa có'}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 align-top">
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenPresentation(sc)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#102A43] hover:bg-slate-100 min-h-[40px]"
                      >
                        <MonitorPlay className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Trình chiếu</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPrintSheet(sc)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#102A43] hover:bg-slate-100 min-h-[40px]"
                      >
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Phiếu 5N</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditScenario(sc.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#102A43] text-white px-3 py-1.5 text-xs font-medium hover:bg-[#1a3d5f] min-h-[40px]"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{sc.status === 'published' ? 'Sửa (tạo nháp mới)' : 'Biên soạn / Duyệt'}</span>
                      </button>
                      {sc.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRevokingId(sc.id);
                            setRevokeReason('');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 min-h-[40px]"
                        >
                          <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Thu hồi</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Revoke modal */}
      {revokingId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-dialog-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 border border-slate-200 space-y-4">
            <h3 id="revoke-dialog-title" className="text-lg font-bold text-[#102A43]">
              Thu hồi học liệu khỏi cổng học sinh
            </h3>
            <p className="text-sm text-slate-600">
              Bài học bị thu hồi sẽ lập tức ẩn khỏi danh sách công khai trên thiết bị này. Lịch sử làm bài trước đó vẫn giữ nguyên theo phiên bản cũ. Lưu ý: không thể tự thu hồi ngay trên thiết bị khác đang mất mạng.
            </p>
            <div>
              <label htmlFor="revoke-reason" className="block text-sm font-medium text-[#102A43] mb-1">
                Lý do thu hồi (bắt buộc):
              </label>
              <textarea
                id="revoke-reason"
                rows={3}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="Ví dụ: Cần cập nhật lại căn cứ báo hiệu giao thông..."
                className="w-full rounded-lg border border-slate-300 p-2.5 text-base"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokingId(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 min-h-[44px]"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={revokeReason.trim().length < 5}
                onClick={() => {
                  onRevokeScenario(revokingId, revokeReason.trim());
                  setRevokingId(null);
                }}
                className="rounded-lg bg-red-700 text-white px-4 py-2 text-sm font-semibold hover:bg-red-800 disabled:opacity-40 min-h-[44px]"
              >
                Xác nhận thu hồi
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 flex items-start gap-2.5">
        <FileText className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Quy tắc quản trị phiên bản: Sửa nội dung của một tình huống đã phát hành sẽ luôn tạo ra phiên bản <strong>Nháp</strong> mới (v+1) và không giữ phê duyệt cũ.
        </span>
      </div>
    </div>
  );
};
