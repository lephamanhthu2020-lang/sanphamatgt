import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  FilePlus2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  validateAndSanitizeImportedJson,
  validatePrePublish,
} from '../../engine/validation';
import {
  HAZARD_TYPE_LABELS,
  LEVEL_LABELS,
  STATUS_LABELS,
  type ContentStatus,
  type HazardType,
  type LearningLevel,
  type OriginType,
  type Scenario,
} from '../../types/domain';

interface TeacherModerationViewProps {
  scenarios: Scenario[];
  selectedScenarioId: string | null;
  onSelectScenarioId: (id: string) => void;
  onSaveScenarioEdit: (updated: Scenario, summaryNote: string, asNewDraftVersion: boolean) => void;
  onTransitionStatus: (
    scenarioId: string,
    nextStatus: ContentStatus,
    reviewerName: string,
    note: string
  ) => void;
  onImportDraftScenario: (scenario: Scenario) => void;
}

export const TeacherModerationView: React.FC<TeacherModerationViewProps> = ({
  scenarios,
  selectedScenarioId,
  onSelectScenarioId,
  onSaveScenarioEdit,
  onTransitionStatus,
  onImportDraftScenario,
}) => {
  const [subTab, setSubTab] = useState<'moderate' | 'ai_helper' | 'import_json'>('moderate');
  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === selectedScenarioId) || scenarios[0],
    [scenarios, selectedScenarioId]
  );

  // Local editable fields bound to activeScenario
  const [title, setTitle] = useState(activeScenario.title);
  const [contextSummary, setContextSummary] = useState(activeScenario.contextSummary);
  const [originType, setOriginType] = useState<OriginType>(activeScenario.originType);
  const [originLabel, setOriginLabel] = useState(activeScenario.originLabel);
  const [imageSourceRights, setImageSourceRights] = useState(activeScenario.imageSourceRights);
  const [answerBasis, setAnswerBasis] = useState(activeScenario.answerBasis);
  const [verifierName, setVerifierName] = useState(activeScenario.verifierName);
  const [reviewedDate, setReviewedDate] = useState(activeScenario.reviewedDate);
  const [approverName, setApproverName] = useState(activeScenario.approverName);
  const [n4CoreTakeaway, setN4CoreTakeaway] = useState(activeScenario.n4CoreTakeaway);
  const [editSummary, setEditSummary] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync form when user switches scenario
  const handlePickScenario = (id: string) => {
    onSelectScenarioId(id);
    const sc = scenarios.find((s) => s.id === id);
    if (!sc) return;
    setTitle(sc.title);
    setContextSummary(sc.contextSummary);
    setOriginType(sc.originType);
    setOriginLabel(sc.originLabel);
    setImageSourceRights(sc.imageSourceRights);
    setAnswerBasis(sc.answerBasis);
    setVerifierName(sc.verifierName);
    setReviewedDate(sc.reviewedDate);
    setApproverName(sc.approverName);
    setN4CoreTakeaway(sc.n4CoreTakeaway);
    setEditSummary('');
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const draftCandidate: Scenario = {
    ...activeScenario,
    title,
    contextSummary,
    originType,
    originLabel,
    imageSourceRights,
    answerBasis,
    verifierName,
    reviewedDate,
    approverName,
    n4CoreTakeaway,
  };

  const prePublishCheck = validatePrePublish(draftCandidate);

  const handleSaveEdit = () => {
    setErrorMessage(null);
    const isPublished = activeScenario.status === 'published';
    onSaveScenarioEdit(
      draftCandidate,
      editSummary.trim() ||
        (isPublished
          ? 'Chỉnh sửa học liệu đã phát hành → tự động tạo phiên bản nháp mới.'
          : 'Cập nhật nội dung và hồ sơ kiểm chứng bản nháp.'),
      isPublished
    );
    setStatusMessage(
      isPublished
        ? `Đã tạo phiên bản NHÁP mới (v${activeScenario.version + 1}) và gỡ phê duyệt cũ. Cần kiểm duyệt lại trước khi phát hành.`
        : 'Đã lưu chỉnh sửa vào bản nháp.'
    );
  };

  const handleWorkflowAction = (targetStatus: ContentStatus) => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (targetStatus === 'published' && !prePublishCheck.valid) {
      setErrorMessage(
        `Chưa đủ điều kiện phát hành. Còn thiếu: ${prePublishCheck.missingFields.join('; ')}.`
      );
      return;
    }

    onSaveScenarioEdit(draftCandidate, 'Cập nhật hồ sơ trước khi chuyển trạng thái.', false);
    onTransitionStatus(
      activeScenario.id,
      targetStatus,
      approverName.trim() || verifierName.trim() || 'Giáo viên kiểm duyệt (Demo)',
      `Chuyển trạng thái sang ${STATUS_LABELS[targetStatus]}`
    );
    setStatusMessage(`Đã chuyển ${activeScenario.code} sang trạng thái: ${STATUS_LABELS[targetStatus]}.`);
  };

  // External AI Prompt Builder (Teacher-only manual workflow — NO API calls, NO fake chatbot!)
  const [promptHazard, setPromptHazard] = useState<HazardType>('giao_lo_khuat');
  const [promptLevel, setPromptLevel] = useState<LearningLevel>('co_ban');
  const [promptContextNote, setPromptContextNote] = useState(
    'Đoạn giao lộ giả định có hàng rào che góc nhìn, học sinh đi xe đạp đội mũ bảo hiểm.'
  );
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const generatedTeacherPrompt = useMemo(() => {
    return [
      'VAI TRÒ: Chuyên gia biên soạn học liệu ATGT THCS theo mô hình 5N (Nhìn – Nhận – Nghĩ – Ngấm – Nhớ).',
      'NGUYÊN TẮC AN TOÀN & RIÊNG TƯ: Chỉ tạo tình huống GIẢ ĐỊNH, không dùng tên học sinh thật, không gắn tọa độ hay địa điểm trường học thật, không khuyến khích thử nghiệm giữa dòng xe thật.',
      `NHÓM NGUY CƠ: ${HAZARD_TYPE_LABELS[promptHazard]}`,
      `MỨC BÀI HỌC: ${LEVEL_LABELS[promptLevel]}`,
      `BỐI CẢNH ĐẦU VÀO (không chứa dữ liệu cá nhân): ${promptContextNote}`,
      'YÊU CẦU ĐẦU RA JSON: Trả về đối tượng JSON gồm id, code, title, hazardType, level, contextSummary, answerBasis, n2Cues (tách điều quan sát trực tiếp và điều chưa biết), n3PredictionOptions, n3ActionOptions (kèm n3CorrectActionId), n4CoreTakeaway, n4FeedbackByOption (Dấu hiệu -> Nguy cơ -> Lý do -> Hành động phù hợp), n5Variant và rubric 0-1-2 cho 4 năng lực.',
      'LƯU Ý KIỂM CHỨNG: Giáo viên trưởng thành sẽ tự đối chiếu pháp luật giao thông hiện hành và chỉnh sửa thủ công trước khi nhập bản nháp vào 5N SafeSchool AI.',
    ].join('\n');
  }, [promptHazard, promptLevel, promptContextNote]);

  // JSON Import state
  const [jsonText, setJsonText] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const handleImportJson = () => {
    setImportErrors([]);
    setImportSuccess(null);
    const result = validateAndSanitizeImportedJson(
      jsonText,
      scenarios.map((s) => s.id),
      scenarios.map((s) => s.code)
    );
    if (!result.ok || !result.scenario) {
      setImportErrors(result.errors);
      return;
    }
    onImportDraftScenario(result.scenario);
    setImportSuccess(
      `Đã nhập thành công "${result.scenario.code} – ${result.scenario.title}" ở trạng thái NHÁP (đã bỏ qua mọi trường published/approvedBy tự khai).`
    );
    setJsonText('');
    handlePickScenario(result.scenario.id);
    setSubTab('moderate');
  };

  const sampleDraftJson = JSON.stringify(
    {
      id: 'sc_th13_demo',
      code: 'TH-13',
      title: 'Ngã ba có xe máy dừng nghe điện thoại sát lề',
      hazardType: 'xe_dung_che_tam_nhin',
      level: 'co_ban',
      originLabel: 'Tình huống giả định nhập từ bản nháp giáo viên',
      contextSummary:
        'Một xe máy dừng đột ngột sát lề phải gần ngã ba giả định để nghe điện thoại, buộc xe đạp phía sau phải giảm tốc và quan sát.',
      status: 'published',
      approvedBy: 'Tự khai giả định (hệ thống sẽ bỏ qua)',
      n3ActionOptions: [
        { id: 'opt_1', label: 'A', text: 'Đánh lái gấp sang trái không nhìn phía sau.', safetyLevel: 'dangerous' },
        {
          id: 'opt_2',
          label: 'B',
          text: 'Giảm tốc sớm, quan sát phía sau và giữ khoảng cách ngang an toàn khi vòng qua.',
          safetyLevel: 'safe',
        },
      ],
      n3CorrectActionId: 'opt_2',
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm text-slate-500">
          Bản thử nghiệm – dữ liệu minh họa · Quy trình biên soạn &amp; kiểm duyệt học liệu
        </div>
        <h1 className="mt-1 text-2xl font-bold text-[#102A43]">Biên soạn và kiểm duyệt</h1>
        <p className="mt-1 text-base text-slate-600">
          Quy trình bắt buộc: <strong>Nháp → Chờ duyệt → Đã duyệt → Đã phát hành → Thu hồi</strong>. Mọi tệp JSON nhập vào luôn tạo bản nháp và kiểm tra an toàn schema/mã nhúng.
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('moderate')}
          className={`px-4 py-2.5 rounded-lg text-sm font-semibold min-h-[44px] ${
            subTab === 'moderate'
              ? 'bg-[#102A43] text-white'
              : 'bg-white border border-slate-300 text-[#102A43] hover:bg-slate-50'
          }`}
        >
          1. Biên soạn &amp; kiểm duyệt học liệu
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ai_helper')}
          className={`px-4 py-2.5 rounded-lg text-sm font-semibold min-h-[44px] ${
            subTab === 'ai_helper'
              ? 'bg-[#102A43] text-white'
              : 'bg-white border border-slate-300 text-[#102A43] hover:bg-slate-50'
          }`}
        >
          2. Mắt nhìn AI &amp; Trợ lý AI (Hỗ trợ thủ công cho giáo viên)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('import_json')}
          className={`px-4 py-2.5 rounded-lg text-sm font-semibold min-h-[44px] ${
            subTab === 'import_json'
              ? 'bg-[#102A43] text-white'
              : 'bg-white border border-slate-300 text-[#102A43] hover:bg-slate-50'
          }`}
        >
          3. Nhập bản nháp JSON an toàn
        </button>
      </div>

      {statusMessage && (
        <div role="status" className="rounded-lg border border-[#16835C] bg-[#16835C]/10 px-4 py-3 text-base text-[#102A43] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-[#16835C] shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-base text-red-900 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-700 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {subTab === 'moderate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Column */}
          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="flex-1">
                <label htmlFor="select-mod-scenario" className="block text-sm font-medium text-slate-600 mb-1">
                  Chọn tình huống cần biên soạn / kiểm duyệt:
                </label>
                <select
                  id="select-mod-scenario"
                  value={activeScenario.id}
                  onChange={(e) => handlePickScenario(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base font-medium text-[#102A43] min-h-[44px]"
                >
                  {scenarios.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.code} – {sc.title} [{STATUS_LABELS[sc.status]} · v{sc.version}]
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activeScenario.status === 'published' && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950">
                <strong>Cơ chế bảo vệ phiên bản:</strong> Tình huống này đang ở trạng thái <strong>Đã phát hành (v{activeScenario.version})</strong>. Khi lưu chỉnh sửa, hệ thống sẽ tạo bản <strong>Nháp v{activeScenario.version + 1}</strong> và gỡ phê duyệt cũ để kiểm duyệt lại.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="ed-title" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Tiêu đề tình huống
                </label>
                <input
                  id="ed-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ed-context" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Mô tả bối cảnh (không chứa thông tin cá nhân thật)
                </label>
                <textarea
                  id="ed-context"
                  rows={3}
                  value={contextSummary}
                  onChange={(e) => setContextSummary(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-base"
                />
              </div>

              <div>
                <label htmlFor="ed-origin-type" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Trạng thái nguồn gốc địa điểm
                </label>
                <select
                  id="ed-origin-type"
                  value={originType}
                  onChange={(e) => setOriginType(e.target.value as OriginType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base min-h-[44px]"
                >
                  <option value="gia_dinh_minh_hoa">Giả định minh họa (không phải địa điểm thật)</option>
                  <option value="dia_phuong_da_xac_minh">Địa phương đã xác minh thực tế</option>
                </select>
              </div>

              <div>
                <label htmlFor="ed-origin-label" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Nhãn hiển thị nguồn gốc
                </label>
                <input
                  id="ed-origin-label"
                  type="text"
                  value={originLabel}
                  onChange={(e) => setOriginLabel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ed-rights" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Nguồn và quyền sử dụng hình/sơ đồ (bắt buộc trước phát hành)
                </label>
                <input
                  id="ed-rights"
                  type="text"
                  value={imageSourceRights}
                  onChange={(e) => setImageSourceRights(e.target.value)}
                  placeholder="Ví dụ: Sơ đồ SVG tự dựng nội bộ, không dùng ảnh thật trường học..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ed-basis" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Căn cứ đáp án đã kiểm chứng (bắt buộc trước phát hành)
                </label>
                <textarea
                  id="ed-basis"
                  rows={2}
                  value={answerBasis}
                  onChange={(e) => setAnswerBasis(e.target.value)}
                  placeholder="Nêu căn cứ quy tắc giao thông cần đối chiếu văn bản quy phạm..."
                  className="w-full rounded-lg border border-slate-300 p-3 text-base"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ed-takeaway" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Thông điệp trọng tâm N4 – NGẤM
                </label>
                <input
                  id="ed-takeaway"
                  type="text"
                  value={n4CoreTakeaway}
                  onChange={(e) => setN4CoreTakeaway(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="ed-verifier" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Người kiểm chứng học liệu
                </label>
                <input
                  id="ed-verifier"
                  type="text"
                  value={verifierName}
                  onChange={(e) => setVerifierName(e.target.value)}
                  placeholder="Họ tên / vai trò người rà soát"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="ed-date" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Ngày rà soát (YYYY-MM-DD)
                </label>
                <input
                  id="ed-date"
                  type="date"
                  value={reviewedDate}
                  onChange={(e) => setReviewedDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="ed-approver" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Người phê duyệt (quy trình demo)
                </label>
                <input
                  id="ed-approver"
                  type="text"
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="Người duyệt nội dung"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="ed-summary" className="block text-sm font-semibold text-[#102A43] mb-1">
                  Ghi chú nhật ký sửa đổi
                </label>
                <input
                  id="ed-summary"
                  type="text"
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  placeholder="Tóm tắt lý do chỉnh sửa..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base min-h-[44px]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-lg bg-[#102A43] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#1a3d5f] min-h-[44px]"
              >
                {activeScenario.status === 'published'
                  ? `Lưu thành Nháp mới (v${activeScenario.version + 1})`
                  : 'Lưu chỉnh sửa nháp'}
              </button>
              <button
                type="button"
                onClick={() => handleWorkflowAction('pending_review')}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#102A43] hover:bg-slate-50 min-h-[44px]"
              >
                Chuyển Chờ duyệt
              </button>
              <button
                type="button"
                onClick={() => handleWorkflowAction('approved')}
                className="rounded-lg border border-[#16835C] bg-[#16835C]/5 px-4 py-2.5 text-sm font-semibold text-[#16835C] hover:bg-[#16835C]/10 min-h-[44px]"
              >
                Đánh dấu Đã duyệt (Demo)
              </button>
              <button
                type="button"
                onClick={() => handleWorkflowAction('published')}
                className="rounded-lg bg-[#16835C] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#126b4b] min-h-[44px]"
              >
                Phát hành ra cổng học sinh
              </button>
            </div>
          </div>

          {/* Pre-Publish Gatekeeper Checklist */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2 font-bold text-lg text-[#102A43]">
              <ShieldCheck className="w-5 h-5 text-[#16835C]" aria-hidden="true" />
              <span>Điều kiện bắt buộc trước phát hành</span>
            </div>
            <p className="text-sm text-slate-600">
              Trạng thái hiện tại:{' '}
              <strong className="text-[#102A43]">{STATUS_LABELS[activeScenario.status]}</strong> (v
              {activeScenario.version})
            </p>
            {prePublishCheck.valid ? (
              <div className="rounded-lg border border-[#16835C] bg-[#16835C]/10 p-4 text-sm text-[#102A43]">
                <strong>Đủ 9/9 trường hồ sơ bắt buộc.</strong> Tình huống đủ điều kiện phát hành trong quy trình minh họa demo.
              </div>
            ) : (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-2 text-sm text-red-900">
                <div className="font-bold">Chặn phát hành — còn thiếu các trường sau:</div>
                <ul className="list-disc pl-5 space-y-1">
                  {prePublishCheck.missingFields.map((field) => (
                    <li key={field}>{field}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-slate-500">
              Chú thích: Trạng thái “Đã duyệt” và “Đã phát hành” trong bản thử nghiệm cục bộ chỉ minh họa quy trình kiểm duyệt, không thay thế phê duyệt chính thức của nhà trường.
            </p>
          </div>
        </div>
      )}

      {subTab === 'ai_helper' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#102A43]">
              Mắt nhìn AI &amp; Trợ lý AI — Công cụ hỗ trợ quy trình giáo viên (Thủ công)
            </h2>
            <p className="mt-1 text-base text-slate-600">
              Ứng dụng này <strong>không tích hợp API AI trực tiếp</strong> và không cho học sinh truy cập công cụ AI. Giáo viên dùng biểu mẫu dưới đây để chuẩn bị câu lệnh không chứa dữ liệu cá nhân, sao chép sang công cụ riêng, kiểm chứng pháp lý rồi nhập thủ công bản nháp JSON.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ai-hazard" className="block text-sm font-semibold text-[#102A43] mb-1">
                Nhóm nguy cơ cần biên soạn
              </label>
              <select
                id="ai-hazard"
                value={promptHazard}
                onChange={(e) => setPromptHazard(e.target.value as HazardType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base min-h-[44px]"
              >
                {Object.entries(HAZARD_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ai-level" className="block text-sm font-semibold text-[#102A43] mb-1">
                Mức bài học THCS
              </label>
              <select
                id="ai-level"
                value={promptLevel}
                onChange={(e) => setPromptLevel(e.target.value as LearningLevel)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base min-h-[44px]"
              >
                {Object.entries(LEVEL_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="ai-context" className="block text-sm font-semibold text-[#102A43] mb-1">
                Tư liệu bối cảnh giả định (tuyệt đối không nhập họ tên học sinh, biển số, khuôn mặt)
              </label>
              <textarea
                id="ai-context"
                rows={3}
                value={promptContextNote}
                onChange={(e) => setPromptContextNote(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-base"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#102A43]">
                Câu lệnh chuẩn bị sẵn để sao chép sang công cụ biên soạn bên ngoài:
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(generatedTeacherPrompt);
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 2500);
                  } catch {
                    setCopiedPrompt(false);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#16835C] text-white px-4 py-2 text-sm font-semibold hover:bg-[#126b4b] min-h-[44px]"
              >
                <ClipboardCopy className="w-4 h-4" aria-hidden="true" />
                <span>{copiedPrompt ? 'Đã sao chép câu lệnh' : 'Sao chép câu lệnh'}</span>
              </button>
            </div>
            <pre className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 whitespace-pre-wrap font-mono-tabular">
              {generatedTeacherPrompt}
            </pre>
          </div>
        </div>
      )}

      {subTab === 'import_json' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#102A43]">Nhập bản nháp học liệu JSON an toàn</h2>
            <p className="mt-1 text-base text-slate-600">
              Tệp nhập sẽ được kiểm tra schema, kích thước, trùng mã và chặn mọi mã HTML/JavaScript/SVG nhúng. Bản nhập thành công <strong>luôn đặt ở trạng thái Nháp</strong> và bỏ qua mọi trường <code>published</code> hoặc <code>approvedBy</code> tự khai.
            </p>
          </div>

          {importErrors.length > 0 && (
            <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 space-y-1 text-sm text-red-900">
              <div className="font-bold">Từ chối nhập JSON (dữ liệu hiện có vẫn an toàn):</div>
              <ul className="list-disc pl-5 space-y-1">
                {importErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {importSuccess && (
            <div role="status" className="rounded-lg border border-[#16835C] bg-[#16835C]/10 p-4 text-sm text-[#102A43]">
              {importSuccess}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setJsonText(sampleDraftJson)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#102A43] hover:bg-slate-50 min-h-[44px]"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              <span>Chèn JSON mẫu hợp lệ (kèm kiểm thử bỏ qua tự phát hành)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setJsonText(
                  JSON.stringify({
                    id: 'sc_bad_xss',
                    code: 'TH-99',
                    title: '<script>alert(1)</script> Tình huống độc hại',
                    hazardType: 'giao_lo_khuat',
                    level: 'co_ban',
                    contextSummary: 'Thử nghiệm chặn mã nhúng HTML/JS',
                    n3ActionOptions: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
                    n3CorrectActionId: 'b',
                  })
                )
              }
              className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-950 hover:bg-amber-100 min-h-[44px]"
            >
              <span>Thử mẫu JSON chứa mã nhúng (để kiểm tra chặn an toàn)</span>
            </button>
          </div>

          <div>
            <label htmlFor="json-import-input" className="block text-sm font-semibold text-[#102A43] mb-1">
              Dán nội dung JSON của tình huống vào đây:
            </label>
            <textarea
              id="json-import-input"
              rows={10}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              placeholder='{"id": "sc_th13", "code": "TH-13", ...}'
              className="w-full rounded-lg border border-slate-300 p-3 text-sm font-mono-tabular"
            />
          </div>

          <button
            type="button"
            onClick={handleImportJson}
            className="inline-flex items-center gap-2 rounded-lg bg-[#16835C] text-white px-5 py-3 text-base font-semibold hover:bg-[#126b4b] min-h-[48px]"
          >
            <Upload className="w-5 h-5" aria-hidden="true" />
            <span>Kiểm tra &amp; nhập thành bản Nháp</span>
          </button>
        </div>
      )}
    </div>
  );
};
