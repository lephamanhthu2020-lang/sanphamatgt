import React, { useState } from 'react';
import {
  CheckCircle2,
  DownloadCloud,
  HardDrive,
  LogOut,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import type { OfflinePackMeta, Scenario } from '../../types/domain';
import { PWAInstallButton } from '../PWAInstallButton';

interface TeacherDataSettingsViewProps {
  publishedScenarios: Scenario[];
  offlinePack: OfflinePackMeta | null;
  activeLearnerAliasId: string;
  onDownloadOfflinePack: () => Promise<void>;
  onClearOfflinePack: () => Promise<void>;
  onEndStudentSession: () => Promise<void>;
  onResetDemoAll: () => Promise<void>;
}

export const TeacherDataSettingsView: React.FC<TeacherDataSettingsViewProps> = ({
  publishedScenarios,
  offlinePack,
  activeLearnerAliasId,
  onDownloadOfflinePack,
  onClearOfflinePack,
  onEndStudentSession,
  onResetDemoAll,
}) => {
  const isOnline = useOnlineStatus();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const runAction = async (fn: () => Promise<void>, successMsg: string) => {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      setNotice(successMsg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm text-slate-500">
          Bản thử nghiệm – dữ liệu minh họa · Lưu trữ cục bộ, ngoại tuyến &amp; quyền riêng tư
        </div>
        <h1 className="mt-1 text-2xl font-bold text-[#102A43]">Dữ liệu, ngoại tuyến và cài đặt</h1>
        <p className="mt-1 text-base text-slate-600">
          Quản lý gói học liệu đã phát hành dùng khi mất mạng, kết thúc phiên trên thiết bị dùng chung và rà soát phạm vi lưu trữ cục bộ.
        </p>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-[#16835C] bg-[#16835C]/10 px-4 py-3 text-base text-[#102A43] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-[#16835C] shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Connectivity & PWA Status */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {isOnline ? (
              <Wifi className="w-6 h-6 text-[#16835C]" aria-hidden="true" />
            ) : (
              <WifiOff className="w-6 h-6 text-amber-700" aria-hidden="true" />
            )}
            <div>
              <h2 className="text-lg font-bold text-[#102A43]">
                Trạng thái kết nối thực tế: {isOnline ? 'Đang trực tuyến' : 'Đang ngoại tuyến (Offline)'}
              </h2>
              <p className="text-sm text-slate-600">
                Ứng dụng chạy hoàn toàn cục bộ trên trình duyệt, không có máy chủ đồng bộ đám mây nên không hiển thị trạng thái “đã đồng bộ”.
              </p>
            </div>
          </div>
          <PWAInstallButton />
        </div>
      </section>

      {/* Offline Published Learning Pack Manager */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 font-bold text-lg text-[#102A43]">
          <HardDrive className="w-5 h-5 text-[#16835C]" aria-hidden="true" />
          <span>Gói học liệu ngoại tuyến (chỉ gồm bài đã phát hành)</span>
        </div>
        <p className="text-sm text-slate-600">
          Chỉ lưu gói học liệu <strong>đã phát hành</strong> phục vụ học khi mất mạng ({publishedScenarios.length} tình huống). Không tự cache bản nháp quản trị hay dữ liệu nhạy cảm.
        </p>

        {offlinePack ? (
          <div className="rounded-lg border border-[#16835C]/30 bg-[#16835C]/5 p-4 text-sm space-y-1.5">
            <div className="font-bold text-[#102A43]">
              Đã tải gói ngoại tuyến · Phiên bản {offlinePack.packVersion}
            </div>
            <div className="text-slate-700 font-mono-tabular">
              Số bài đã đóng gói: {offlinePack.scenarioCount} · Dung lượng:{' '}
              {(offlinePack.byteSize / 1024).toFixed(1)} KB · Ngày rà soát mới nhất:{' '}
              {offlinePack.lastReviewedDate}
            </div>
            <div className="text-xs text-slate-600">
              Thời điểm tải: {new Date(offlinePack.downloadedAt).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-slate-600 pt-1">{offlinePack.updateMethodNote}</p>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            Chưa tải riêng gói học liệu ngoại tuyến. Nhấn nút bên dưới để đóng gói toàn bộ tình huống đã phát hành vào bộ nhớ cục bộ IndexedDB.
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAction(
                onDownloadOfflinePack,
                'Đã tải và lưu gói học liệu đã phát hành vào bộ nhớ ngoại tuyến.'
              )
            }
            className="inline-flex items-center gap-2 rounded-lg bg-[#16835C] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#126b4b] disabled:opacity-50 min-h-[44px]"
          >
            <DownloadCloud className="w-4 h-4" aria-hidden="true" />
            <span>{offlinePack ? 'Cập nhật lại gói học liệu ngoại tuyến' : 'Tải gói học liệu học ngoại tuyến'}</span>
          </button>

          {offlinePack && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  onClearOfflinePack,
                  'Đã xóa gói học liệu ngoại tuyến khỏi bộ nhớ thiết bị.'
                )
              }
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#102A43] hover:bg-slate-50 min-h-[44px]"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Xóa gói đã tải</span>
            </button>
          )}
        </div>

        <p className="text-xs text-slate-500">
          Tác dụng khi xóa bộ nhớ trình duyệt: Việc xóa dữ liệu trang web trong cài đặt trình duyệt sẽ xóa toàn bộ gói ngoại tuyến, bài đang làm dở và kết quả thử nghiệm lưu trong IndexedDB/localStorage.
        </p>
      </section>

      {/* Shared Device Session End & Demo Reset */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#102A43]">
          Thiết bị dùng chung, quyền riêng tư &amp; Đặt lại dữ liệu demo
        </h2>

        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1.5">
            <p>
              <strong>Minh bạch về bảo mật cục bộ:</strong> Trong bản demo này, mọi dữ liệu được lưu trên trình duyệt bằng IndexedDB/localStorage. Bất kỳ ai có quyền truy cập thiết bị này đều có thể xem dữ liệu cục bộ; <strong>IndexedDB/localStorage không phải kho dữ liệu được bảo vệ cấp trường</strong>.
            </p>
            <p>
              Nút chuyển vai trò (Học sinh / Giáo viên) chỉ để xem thử giao diện và chức năng, <strong>không phải đăng nhập hay phân quyền bảo mật</strong>. Trước khi thí điểm nhiều người dùng thật, cần triển khai máy chủ có xác thực, kiểm tra quyền phía máy chủ và quy định bảo vệ dữ liệu gán mã.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-base text-[#102A43]">Kết thúc phiên học sinh</h3>
            <p className="text-sm text-slate-600">
              Phạm vi xóa: Xóa các bài đang làm dở và dấu tích 60 giây của mã{' '}
              <strong className="font-mono-tabular">{activeLearnerAliasId}</strong>, chuyển về màn hình Học sinh. Giữ nguyên ngân hàng học liệu và các bài đã nộp/khóa.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  onEndStudentSession,
                  `Đã kết thúc phiên của ${activeLearnerAliasId} (xóa bài dở và phiếu 60 giây, giữ nguyên bài đã chốt).`
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#1a3d5f] min-h-[44px]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Kết thúc phiên trên thiết bị dùng chung</span>
            </button>
          </div>

          <div className="rounded-lg border border-red-200 bg-red-50/40 p-4 space-y-3">
            <h3 className="font-bold text-base text-red-900">Xóa toàn bộ dữ liệu thử nghiệm</h3>
            <p className="text-sm text-slate-700">
              Phạm vi xóa: Xóa sạch toàn bộ lượt làm bài, điểm chấm, bản nháp chỉnh sửa, gói ngoại tuyến và khôi phục về 12 bài luyện + 18 bài đo ban đầu (trạng thái báo cáo rỗng).
            </p>
            {!confirmReset ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-800 hover:bg-red-50 min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Đặt lại toàn bộ bản demo</span>
              </button>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await runAction(
                      onResetDemoAll,
                      'Đã đặt lại toàn bộ dữ liệu bản demo về trạng thái sạch ban đầu.'
                    );
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-red-700 text-white px-4 py-2.5 text-sm font-semibold hover:bg-red-800 min-h-[44px]"
                >
                  Xác nhận xóa sạch dữ liệu demo
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 min-h-[44px]"
                >
                  Hủy
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
