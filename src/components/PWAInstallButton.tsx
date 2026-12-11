import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#16835C] text-white font-medium hover:bg-[#126b4b] transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
          compact ? 'px-3 py-2 text-sm' : 'px-4 py-2.5 text-base'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Cài ứng dụng PWA</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-[#102A43] font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
          compact ? 'px-3 py-2 text-sm' : 'px-4 py-2.5 text-base'
        }`}
      >
        <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{isIOS ? 'Cài lên iPhone / iPad' : 'Hướng dẫn cài PWA'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 border border-slate-200 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-guide-title" className="text-lg font-semibold text-[#102A43]">
                {isIOS ? 'Cài 5N SafeSchool AI trên iPhone / iPad' : 'Cài đặt ứng dụng lên thiết bị'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Đóng hướng dẫn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isIOS ? (
              <ol className="mt-4 space-y-2 text-base text-slate-700 list-decimal pl-5">
                <li>Chạm nút <strong>Chia sẻ (Share)</strong> trên thanh công cụ trình duyệt Safari.</li>
                <li>Cuộn xuống và chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.</li>
                <li>Chạm <strong>Thêm</strong> để mở nhanh ứng dụng như phần mềm độc lập.</li>
              </ol>
            ) : (
              <div className="mt-4 space-y-2 text-base text-slate-700">
                <p>
                  Trên Chrome / Edge / Android, chọn biểu tượng cài đặt trên thanh địa chỉ hoặc menu trình duyệt →{' '}
                  <strong>Cài đặt ứng dụng / Thêm vào màn hình chính</strong>.
                </p>
                <p className="text-sm text-slate-600">
                  Lưu ý: Trên trình duyệt không hỗ trợ cài PWA, ứng dụng web vẫn hoạt động bình thường trên trình duyệt.
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#102A43] text-white py-2.5 text-base font-medium hover:bg-[#1a3d5f] min-h-[44px]"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};
