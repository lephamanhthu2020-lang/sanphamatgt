import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, X } from 'lucide-react';
import type { Scenario } from '../types/domain';
import { ScenarioDiagramSVG } from './ScenarioDiagramSVG';

interface ClassroomPresentationModalProps {
  scenario: Scenario;
  onClose: () => void;
}

export const ClassroomPresentationModal: React.FC<ClassroomPresentationModalProps> = ({
  scenario,
  onClose,
}) => {
  const [slide, setSlide] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [revealAnswer, setRevealAnswer] = useState(false);

  const safeFeedback = scenario.n4FeedbackByOption[scenario.n3CorrectActionId];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#102A43] text-white flex flex-col overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="present-title"
    >
      {/* Top Bar */}
      <div className="px-6 py-4 border-b border-white/15 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <div className="text-sm text-[#F5B942] font-semibold">
            Chế độ trình chiếu lớp học · {scenario.code} (v{scenario.version})
          </div>
          <h2 id="present-title" className="text-xl sm:text-2xl font-bold">
            {scenario.title}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRevealAnswer((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 px-4 py-2 text-sm font-medium min-h-[44px]"
          >
            {revealAnswer ? (
              <>
                <EyeOff className="w-4 h-4" aria-hidden="true" />
                <span>Ẩn đáp án định hướng</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Hiện đáp án định hướng</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5B942] text-[#102A43] px-4 py-2 text-sm font-bold hover:bg-[#eab034] min-h-[44px]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Thoát trình chiếu</span>
          </button>
        </div>
      </div>

      {/* Main Slide Area */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-6 sm:p-10 space-y-6">
        <div className="text-lg font-bold text-[#F5B942]">
          {slide === 1 && 'N1 – NHÌN: Cả lớp cùng quan sát sơ đồ tình huống'}
          {slide === 2 && 'N2 – NHẬN: Chỉ ra dấu hiệu nguy cơ & điều chưa biết'}
          {slide === 3 && 'N3 – NGHĨ: Thảo luận dự đoán và lựa chọn phương án xử lý'}
          {slide === 4 && 'N4 – NGẤM: Chốt thông điệp & phân tích 4 bước'}
          {slide === 5 && 'N5 – NHỚ: Thảo luận tình huống biến thể'}
        </div>

        {slide === 1 && (
          <div className="space-y-5">
            <p className="text-xl leading-relaxed text-slate-100">{scenario.contextSummary}</p>
            <div className="bg-white rounded-xl p-4 text-[#102A43]">
              <ScenarioDiagramSVG
                scenario={scenario}
                selectedZoneIds={[]}
                interactive={false}
                showZoneTypes={revealAnswer}
              />
            </div>
            <p className="text-base text-amber-200">{scenario.n1StaticImageNote}</p>
          </div>
        )}

        {slide === 2 && (
          <div className="space-y-4">
            <p className="text-xl text-slate-100">
              Cả lớp phân biệt: Điều nào nhìn thấy trực tiếp? Điều nào chưa biết phía sau vật cản?
            </p>
            <div className="grid grid-cols-1 gap-3">
              {scenario.n2Cues.map((cue, idx) => (
                <div
                  key={cue.id}
                  className="rounded-xl bg-white/10 border border-white/20 p-5 text-lg"
                >
                  <strong>{idx + 1}.</strong> {cue.text}
                  {revealAnswer && cue.isKeyHazard && (
                    <span className="ml-3 text-[#F5B942] font-bold">
                      → Dấu hiệu nguy cơ trọng tâm
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {slide === 3 && (
          <div className="space-y-5">
            <p className="text-xl font-semibold text-white">{scenario.n3ActionPrompt}</p>
            <div className="grid grid-cols-1 gap-3">
              {scenario.n3ActionOptions.map((opt) => {
                const isCorrect = opt.id === scenario.n3CorrectActionId;
                return (
                  <div
                    key={opt.id}
                    className={`rounded-xl border p-5 text-lg ${
                      revealAnswer && isCorrect
                        ? 'bg-[#16835C] border-[#F5B942] text-white font-semibold'
                        : 'bg-white/10 border-white/20 text-white'
                    }`}
                  >
                    <strong>{opt.label}.</strong> {opt.text}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {slide === 4 && (
          <div className="space-y-6">
            <div className="rounded-xl bg-[#F5B942] text-[#102A43] p-6">
              <div className="text-sm font-bold">THÔNG ĐIỆP TRỌNG TÂM</div>
              <div className="text-2xl sm:text-3xl font-bold mt-1">{scenario.n4CoreTakeaway}</div>
            </div>
            {safeFeedback && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-lg">
                <div className="rounded-xl bg-white/10 p-5">
                  <div className="text-sm text-[#F5B942] font-semibold">1. Dấu hiệu</div>
                  <p className="mt-1">{safeFeedback.sign}</p>
                </div>
                <div className="rounded-xl bg-white/10 p-5">
                  <div className="text-sm text-[#F5B942] font-semibold">2. Nguy cơ</div>
                  <p className="mt-1">{safeFeedback.risk}</p>
                </div>
                <div className="rounded-xl bg-white/10 p-5">
                  <div className="text-sm text-[#F5B942] font-semibold">3. Lý do</div>
                  <p className="mt-1">{safeFeedback.reason}</p>
                </div>
                <div className="rounded-xl bg-[#16835C]/40 border border-[#16835C] p-5">
                  <div className="text-sm text-[#F5B942] font-semibold">4. Hành động phù hợp</div>
                  <p className="mt-1 font-semibold">{safeFeedback.safeAction}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {slide === 5 && (
          <div className="space-y-5">
            <div className="rounded-xl bg-white/10 border border-white/20 p-6 space-y-3">
              <h3 className="text-2xl font-bold text-[#F5B942]">{scenario.n5Variant.title}</h3>
              <p className="text-lg">
                <strong>Điểm thay đổi:</strong> {scenario.n5Variant.changedFactor}
              </p>
              <p className="text-xl font-medium">{scenario.n5Variant.prompt}</p>
            </div>
            <div className="space-y-3">
              {scenario.n5Variant.options.map((opt) => (
                <div
                  key={opt.id}
                  className={`rounded-xl border p-5 text-lg ${
                    revealAnswer && opt.id === scenario.n5Variant.correctOptionId
                      ? 'bg-[#16835C] border-[#F5B942] font-semibold'
                      : 'bg-white/10 border-white/20'
                  }`}
                >
                  <strong>{opt.label}.</strong> {opt.text}
                </div>
              ))}
            </div>
            {revealAnswer && (
              <div className="rounded-xl bg-white text-[#102A43] p-5 text-lg">
                <strong>Lời giải biến thể:</strong> {scenario.n5Variant.explanation}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Slide Controls */}
      <div className="px-6 py-4 border-t border-white/15 flex items-center justify-between gap-4 shrink-0">
        <button
          type="button"
          disabled={slide === 1}
          onClick={() => setSlide((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5)}
          className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 px-5 py-3 text-base font-semibold min-h-[48px]"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          <span>Bước trước</span>
        </button>

        <div className="flex gap-2">
          {([1, 2, 3, 4, 5] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setSlide(n)}
              className={`w-11 h-11 rounded-lg font-bold text-base ${
                slide === n ? 'bg-[#F5B942] text-[#102A43]' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              N{n}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={slide === 5}
          onClick={() => setSlide((s) => Math.min(5, s + 1) as 1 | 2 | 3 | 4 | 5)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#16835C] hover:bg-[#126b4b] disabled:opacity-30 px-5 py-3 text-base font-semibold min-h-[48px]"
        >
          <span>Bước tiếp</span>
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
