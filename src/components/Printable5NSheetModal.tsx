import React from 'react';
import { Printer, X } from 'lucide-react';
import { COMPETENCY_LABELS, type Scenario } from '../types/domain';
import { ScenarioDiagramSVG } from './ScenarioDiagramSVG';

interface Printable5NSheetModalProps {
  scenario: Scenario;
  onClose: () => void;
}

export const Printable5NSheetModal: React.FC<Printable5NSheetModalProps> = ({
  scenario,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-white overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-sheet-title"
    >
      <div className="no-print sticky top-0 z-10 bg-[#102A43] text-white px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold">
          Xem trước phiếu học tập giấy 5N – {scenario.code} (v{scenario.version})
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#16835C] text-white px-4 py-2 text-sm font-semibold hover:bg-[#126b4b] min-h-[44px]"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>In phiếu 5N</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 text-white px-4 py-2 text-sm font-medium hover:bg-white/25 min-h-[44px]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Đóng</span>
          </button>
        </div>
      </div>

      <article className="max-w-4xl mx-auto p-6 sm:p-10 space-y-6 text-[#102A43]">
        <header className="border-b-2 border-[#102A43] pb-4 flex flex-wrap justify-between gap-4">
          <div>
            <div className="text-sm font-semibold">
              PHIẾU HỌC TẬP AN TOÀN GIAO THÔNG 5N – ĐƯỜNG QUEN, KHÔNG CHỦ QUAN
            </div>
            <h1 id="print-sheet-title" className="text-2xl font-bold mt-1">
              {scenario.code}: {scenario.title}
            </h1>
            <div className="text-xs text-slate-600 mt-1">
              {scenario.originLabel} · Phiên bản v{scenario.version} · Rà soát: {scenario.reviewedDate || 'Bản nháp'}
            </div>
          </div>
          <div className="text-sm space-y-1">
            <div>Mã học sinh (gán mã): ___________________</div>
            <div>Lớp / Ngày học: ________________________</div>
          </div>
        </header>

        <section className="space-y-2">
          <h2 className="font-bold text-base">Bối cảnh tình huống</h2>
          <p className="text-sm leading-relaxed">{scenario.contextSummary}</p>
        </section>

        <section className="print-break-inside-avoid">
          <h2 className="font-bold text-base mb-2">N1 – NHÌN (Đánh dấu vùng nhìn thấy và vùng khuất)</h2>
          <ScenarioDiagramSVG
            scenario={scenario}
            selectedZoneIds={[]}
            interactive={false}
            showZoneTypes={false}
          />
        </section>

        <section className="space-y-2 print-break-inside-avoid">
          <h2 className="font-bold text-base">N2 – NHẬN (Khoanh chọn dấu hiệu nguy cơ &amp; tách điều chưa biết)</h2>
          <ul className="space-y-1.5 text-sm">
            {scenario.n2Cues.map((cue, idx) => (
              <li key={cue.id}>
                [ ] {idx + 1}. {cue.text}
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3 print-break-inside-avoid">
          <h2 className="font-bold text-base">N3 – NGHĨ (Dự đoán diễn biến &amp; chọn cách xử lý)</h2>
          <div className="text-sm font-medium">1. {scenario.n3PredictionPrompt}</div>
          <ul className="space-y-1 text-sm pl-4">
            {scenario.n3PredictionOptions.map((o) => (
              <li key={o.id}>
                ( ) {o.label}. {o.text}
              </li>
            ))}
          </ul>
          <div className="text-sm font-medium pt-1">2. {scenario.n3ActionPrompt}</div>
          <ul className="space-y-1 text-sm pl-4">
            {scenario.n3ActionOptions.map((o) => (
              <li key={o.id}>
                ( ) {o.label}. {o.text}
              </li>
            ))}
          </ul>
          <div className="text-sm pt-1">
            3. {scenario.n3ConditionPrompt}
            <div className="border-b border-dashed border-slate-400 h-7" />
            <div className="border-b border-dashed border-slate-400 h-7" />
          </div>
        </section>

        <section className="space-y-2 print-break-inside-avoid">
          <h2 className="font-bold text-base">N4 – NGẤM (Diễn đạt bằng lời của em – Giáo viên chấm theo rubric)</h2>
          <p className="text-sm">{scenario.n4ReflectionPrompt}</p>
          <div className="border-b border-dashed border-slate-400 h-8" />
          <div className="border-b border-dashed border-slate-400 h-8" />
          <div className="border-b border-dashed border-slate-400 h-8" />
        </section>

        <section className="space-y-2 print-break-inside-avoid">
          <h2 className="font-bold text-base">N5 – NHỚ (Tình huống biến thể: {scenario.n5Variant.title})</h2>
          <p className="text-sm">{scenario.n5Variant.changedFactor}</p>
          <p className="text-sm font-medium">{scenario.n5Variant.prompt}</p>
          <ul className="space-y-1 text-sm pl-4">
            {scenario.n5Variant.options.map((o) => (
              <li key={o.id}>
                ( ) {o.label}. {o.text}
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-slate-300 pt-4 print-break-inside-avoid">
          <h2 className="font-bold text-sm mb-2">Khung chấm Rubric 0–1–2 (Dành cho giáo viên)</h2>
          <table className="w-full text-xs border border-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 p-2 text-left">Năng lực</th>
                <th className="border border-slate-300 p-2 text-left">Mức 0</th>
                <th className="border border-slate-300 p-2 text-left">Mức 1</th>
                <th className="border border-slate-300 p-2 text-left">Mức 2</th>
                <th className="border border-slate-300 p-2 w-16">Điểm</th>
              </tr>
            </thead>
            <tbody>
              {scenario.rubrics.map((r) => (
                <tr key={r.competency}>
                  <td className="border border-slate-300 p-2 font-semibold">
                    {COMPETENCY_LABELS[r.competency]}
                  </td>
                  <td className="border border-slate-300 p-2">{r.level0}</td>
                  <td className="border border-slate-300 p-2">{r.level1}</td>
                  <td className="border border-slate-300 p-2">{r.level2}</td>
                  <td className="border border-slate-300 p-2" />
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-slate-600 mt-3">
            Ghi chú: Phiếu dùng cho học tập và mô phỏng trên lớp; không thực hành tình huống nguy hiểm giữa dòng xe thật.
          </p>
        </section>
      </article>
    </div>
  );
};
