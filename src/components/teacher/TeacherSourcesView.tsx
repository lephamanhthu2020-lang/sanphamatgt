import React from 'react';
import { BookMarked, ExternalLink, History } from 'lucide-react';
import {
  STATUS_LABELS,
  type ContentVersion,
  type ReviewRecord,
  type SourceRecord,
} from '../../types/domain';

interface TeacherSourcesViewProps {
  sourceRecords: SourceRecord[];
  contentVersions: ContentVersion[];
  reviewRecords: ReviewRecord[];
}

export const TeacherSourcesView: React.FC<TeacherSourcesViewProps> = ({
  sourceRecords,
  contentVersions,
  reviewRecords,
}) => {
  return (
    <div className="space-y-8">
      <div>
        <div className="text-sm text-slate-500">
          Sổ nguồn tham chiếu, giấy phép tài sản &amp; nhật ký phiên bản học liệu
        </div>
        <h1 className="mt-1 text-2xl font-bold text-[#102A43]">Nguồn và phiên bản</h1>
        <p className="mt-1 text-base text-slate-600">
          Các đường dẫn dưới đây là nguồn cần đối chiếu trực tiếp hiệu lực và nội dung trước khi áp dụng thí điểm thực tế — không phải chứng nhận đã thẩm định pháp lý.
        </p>
      </div>

      {/* Source Registry */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 font-bold text-[#102A43]">
          <BookMarked className="w-5 h-5 text-[#16835C]" aria-hidden="true" />
          <span>Sổ nguồn tham chiếu &amp; bản quyền tài sản ({sourceRecords.length})</span>
        </div>
        <div className="divide-y divide-slate-100">
          {sourceRecords.map((src) => {
            const isHttp = src.url.startsWith('https://') || src.url.startsWith('http://');
            return (
              <div key={src.id} className="p-5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-base text-[#102A43]">{src.title}</h2>
                  <span className="text-xs font-semibold text-amber-800">
                    {src.verificationStatus === 'tai_san_tu_tao'
                      ? 'Tài sản SVG tự tạo nội bộ'
                      : 'Cần xác minh hiệu lực trực tiếp'}
                  </span>
                </div>
                <div className="text-sm text-slate-700">{src.scope}</div>
                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>Ngày kiểm tra: {src.checkedDate}</span>
                  <span aria-hidden="true">·</span>
                  {isHttp ? (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#16835C] hover:underline break-all"
                    >
                      <span>{src.url}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span>{src.url}</span>
                  )}
                </div>
                <p className="text-xs text-slate-600 pt-1">{src.licenseOrOriginNote}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Version & Review History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 font-bold text-[#102A43]">
            <History className="w-5 h-5 text-[#16835C]" aria-hidden="true" />
            <span>Nhật ký phiên bản học liệu ({contentVersions.length})</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {[...contentVersions]
              .sort((a, b) => b.editedAt.localeCompare(a.editedAt))
              .map((ver) => (
                <div key={ver.id} className="p-4 text-sm space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#102A43]">
                      {ver.snapshotTitle} (v{ver.version})
                    </span>
                    <span className="text-xs font-semibold text-slate-600">
                      {STATUS_LABELS[ver.status]}
                    </span>
                  </div>
                  <p className="text-slate-600">{ver.summary}</p>
                  {ver.revocationReason && (
                    <p className="text-xs text-red-700">Lý do thu hồi: {ver.revocationReason}</p>
                  )}
                  <div className="text-xs text-slate-500">
                    Người cập nhật: {ver.editedBy} · {new Date(ver.editedAt).toLocaleString('vi-VN')}
                  </div>
                </div>
              ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 font-bold text-[#102A43]">
            Nhật ký kiểm duyệt &amp; phê duyệt ({reviewRecords.length})
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {[...reviewRecords]
              .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
              .map((rec) => (
                <div key={rec.id} className="p-4 text-sm space-y-1">
                  <div className="font-semibold text-[#102A43]">
                    {rec.scenarioId} (v{rec.version}) · {rec.action}
                  </div>
                  <p className="text-slate-600">{rec.note}</p>
                  <div className="text-xs text-slate-500">
                    {rec.reviewerName} · {new Date(rec.timestamp).toLocaleString('vi-VN')}
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
};
