import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { SIX_INITIATIVE_MODULES } from '../data/sourcesAndFixtures';
import type { Attempt } from '../types/domain';

interface StudentHomeViewProps {
  activeLearnerAliasId: string;
  publishedPracticeCount: number;
  learnerAttempts: Attempt[];
  onGoToMap: () => void;
  onStartQuickLesson: () => void;
  onGoToPassport: () => void;
  onGoToAssessment: () => void;
  onGoToChecklist: () => void;
}

export const StudentHomeView: React.FC<StudentHomeViewProps> = ({
  activeLearnerAliasId,
  publishedPracticeCount,
  learnerAttempts,
  onGoToMap,
  onStartQuickLesson,
  onGoToPassport,
  onGoToAssessment,
  onGoToChecklist,
}) => {
  const completedPracticeCount = new Set(
    learnerAttempts
      .filter((a) => a.mode !== 'assessment' && a.status === 'submitted')
      .map((a) => a.scenarioId)
  ).size;

  const inProgressAttempt = learnerAttempts.find(
    (a) => a.mode !== 'assessment' && a.status === 'in_progress'
  );

  return (
    <div className="space-y-10">
      {/* Hero section — Single dominant focal anchor */}
      <section className="rounded-2xl bg-[#102A43] text-white p-6 sm:p-10 lg:p-12 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-5">
            <div className="text-sm text-[#F5B942] font-medium">
              Sáng kiến ĐƯỜNG QUEN – KHÔNG CHỦ QUAN · Bản thử nghiệm – dữ liệu minh họa
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">
              Đường quen không đồng nghĩa với đường an toàn
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              Mỗi cung đường một bài học – Mỗi học sinh một hành trình an toàn. Luyện tập quan sát vùng khuất, dự đoán nguy cơ và chọn cách xử lý bình tĩnh theo quy trình 5 bước <strong>Nhìn – Nhận – Nghĩ – Ngấm – Nhớ</strong>.
            </p>

            {/* Three required primary actions */}
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={onStartQuickLesson}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#16835C] text-white px-6 py-3.5 text-base font-semibold hover:bg-[#126b4b] transition-colors min-h-[48px] whitespace-nowrap"
              >
                <BookOpen className="w-5 h-5" aria-hidden="true" />
                <span>{inProgressAttempt ? 'Tiếp tục bài học' : 'Bắt đầu bài học'}</span>
              </button>

              <button
                type="button"
                onClick={onGoToMap}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#F5B942] text-[#102A43] px-5 py-3.5 text-base font-semibold hover:bg-[#eab034] transition-colors min-h-[48px] whitespace-nowrap"
              >
                <Compass className="w-5 h-5" aria-hidden="true" />
                <span>Khám phá tình huống</span>
              </button>

              <button
                type="button"
                onClick={onGoToPassport}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 text-white px-5 py-3.5 text-base font-medium hover:bg-white/20 transition-colors min-h-[48px] whitespace-nowrap"
              >
                <Award className="w-5 h-5" aria-hidden="true" />
                <span>Xem tiến bộ</span>
              </button>
            </div>

            {/* Required short safety reminder */}
            <div className="pt-3 flex items-center gap-2.5 text-sm text-amber-200">
              <ShieldAlert className="w-5 h-5 text-[#F5B942] shrink-0" aria-hidden="true" />
              <span>Chỉ học và thao tác khi đã dừng ở nơi an toàn</span>
            </div>
          </div>

          {/* Right concise learner session overview card */}
          <div className="lg:col-span-4 rounded-xl bg-white/10 border border-white/15 p-5 space-y-4">
            <div className="text-sm text-slate-300">Phiên trải nghiệm cục bộ</div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-2 border-b border-white/10 pb-2">
                <span className="text-slate-300">Mã người học giả định</span>
                <strong className="font-mono-tabular text-white">{activeLearnerAliasId}</strong>
              </div>
              <div className="flex justify-between gap-2 border-b border-white/10 pb-2">
                <span className="text-slate-300">Tình huống đã phát hành</span>
                <strong className="font-mono-tabular text-white">{publishedPracticeCount} bài</strong>
              </div>
              <div className="flex justify-between gap-2 border-b border-white/10 pb-2">
                <span className="text-slate-300">Đã hoàn thành (phiên này)</span>
                <strong className="font-mono-tabular text-[#F5B942]">
                  {completedPracticeCount}/{publishedPracticeCount}
                </strong>
              </div>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={onGoToAssessment}
                className="w-full inline-flex items-center justify-between rounded-lg bg-white/10 hover:bg-white/15 px-3.5 py-2.5 text-sm font-medium text-white min-h-[44px]"
              >
                <span>Mở đợt đo T0 / T1 / T2</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onGoToChecklist}
                className="w-full inline-flex items-center justify-between rounded-lg bg-white/10 hover:bg-white/15 px-3.5 py-2.5 text-sm font-medium text-white min-h-[44px]"
              >
                <span>Mở phiếu 60 giây an toàn</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Six Modules Overview — Honest status of each module */}
      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-[#102A43]">
            Sáu phân hệ trong mô hình 5N SafeSchool AI
          </h2>
          <p className="mt-1 text-base text-slate-600">
            Trạng thái triển khai thực tế của từng phân hệ trong bản thử nghiệm cục bộ hiện tại:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SIX_INITIATIVE_MODULES.map((mod) => (
            <div
              key={mod.id}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#16835C]">{mod.status}</div>
                <h3 className="text-lg font-bold text-[#102A43]">{mod.name}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{mod.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Initiative Information & Explicit Non-Endorsement Disclaimer */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex items-center gap-2 text-[#102A43] font-bold text-lg">
          <Info className="w-5 h-5 text-[#16835C] shrink-0" aria-hidden="true" />
          <span>Thông tin sáng kiến tham chiếu</span>
        </div>
        <p className="text-base text-slate-700 leading-relaxed">
          <strong>Tên đầy đủ:</strong> Mô hình giáo dục an toàn giao thông 5N kết hợp trí tuệ nhân tạo và bản đồ tình huống thực tế nhằm phát triển năng lực phòng tránh nguy cơ tai nạn cho học sinh THCS.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-sm text-slate-600 pt-1">
          <div>
            <strong>Tác giả:</strong> Lê Xuân Dương
          </div>
          <div>
            <strong>Đơn vị:</strong> Trường THCS Phùng Chí Kiên, xã Hùng Châu, tỉnh Nghệ An
          </div>
          <div>
            <strong>Cuộc thi tham chiếu:</strong> Sáng kiến An toàn giao thông Việt Nam 2026
          </div>
          <div>
            <strong>Chủ đề:</strong> Chủ đề 3 – Học đường – Học từ đường
          </div>
        </div>
        <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
          Lưu ý minh bạch: Thông tin tác giả và đơn vị chỉ dùng để giới thiệu sáng kiến, không coi là chứng nhận, sự phê duyệt triển khai của nhà trường hoặc bằng chứng sản phẩm đã được thí điểm. Bản thử nghiệm hiện tại chỉ dùng dữ liệu giả định cục bộ và không gọi API AI trực tiếp.
        </p>
      </section>
    </div>
  );
};
