import React from 'react';
import { CheckSquare, Printer, RotateCcw, ShieldAlert, Square } from 'lucide-react';
import { SIXTY_SECOND_CHECKLIST_ITEMS } from '../data/sourcesAndFixtures';
import type { SafetyChecklistState } from '../types/domain';

interface SafetyChecklist60sViewProps {
  checklist: SafetyChecklistState;
  onUpdateChecklist: (next: SafetyChecklistState) => void;
}

export const SafetyChecklist60sView: React.FC<SafetyChecklist60sViewProps> = ({
  checklist,
  onUpdateChecklist,
}) => {
  const toggleItem = (id: string) => {
    const exists = checklist.checkedIds.includes(id);
    const nextIds = exists
      ? checklist.checkedIds.filter((x) => x !== id)
      : [...checklist.checkedIds, id];
    onUpdateChecklist({
      checkedIds: nextIds,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleReset = () => {
    onUpdateChecklist({ checkedIds: [], updatedAt: new Date().toISOString() });
  };

  const completedCount = checklist.checkedIds.length;
  const totalCount = SIXTY_SECOND_CHECKLIST_ITEMS.length;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-sm text-slate-500">Phân hệ bổ sung · Hỗ trợ phiếu giấy</div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#102A43]">
            60 giây an toàn trước khi xuất phát
          </h1>
          <p className="mt-1 text-base text-slate-600">
            Thực hiện nhanh tại nhà hoặc sân trường khi xe đã dựng gọn ở nơi an toàn. Học sinh không có điện thoại có thể sử dụng phiếu giấy in sẵn.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#102A43] hover:bg-slate-50 min-h-[44px]"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Bỏ tích tất cả</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#1a3d5f] min-h-[44px]"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>In phiếu giấy 60 giây</span>
          </button>
        </div>
      </div>

      {/* Explicit required disclaimer */}
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong>Lưu ý quan trọng:</strong> Danh mục này chỉ hỗ trợ hình thành thói quen kiểm tra trước khi đi học. Việc tích đủ các ô <strong>không phải là chứng nhận kỹ thuật phương tiện hay chứng nhận hành trình an toàn</strong>. Không bao giờ thao tác điện thoại khi đang điều khiển xe.
        </div>
      </div>

      {/* Checklist Card */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-sm">
          <span className="font-semibold text-[#102A43]">Danh mục tự kiểm tra 60 giây</span>
          <span className="font-mono-tabular text-slate-600">
            Đã đánh dấu: <strong>{completedCount}/{totalCount}</strong>
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {SIXTY_SECOND_CHECKLIST_ITEMS.map((item) => {
            const checked = checklist.checkedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className="w-full text-left px-5 py-4 flex items-start gap-3.5 hover:bg-slate-50 transition-colors min-h-[56px]"
              >
                {checked ? (
                  <CheckSquare className="w-6 h-6 text-[#16835C] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <Square className="w-6 h-6 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <div className="text-xs font-semibold text-slate-500">{item.group}</div>
                  <div
                    className={`text-base mt-0.5 ${
                      checked ? 'text-[#16835C] font-medium' : 'text-[#102A43]'
                    }`}
                  >
                    {item.label}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {completedCount === totalCount && (
        <div className="rounded-xl border border-[#16835C] bg-[#16835C]/5 p-5 text-base text-[#102A43]">
          Em đã hoàn thành 6 bước rà soát thói quen trước khi xuất phát. Hãy cất điện thoại gọn vào cặp và luôn giữ tinh thần <strong>“Đường quen – Không chủ quan”</strong>.
        </div>
      )}
    </div>
  );
};
