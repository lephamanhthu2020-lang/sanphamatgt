import type { Scenario } from '../types/domain';

export interface PrePublishCheckResult {
  valid: boolean;
  missingFields: string[];
}

export interface JsonImportResult {
  ok: boolean;
  scenario?: Scenario;
  errors: string[];
}

const MAX_IMPORT_BYTES = 500 * 1024; // 500 KB safety cap

const DANGEROUS_PATTERNS = [
  /<\s*script\b/i,
  /<\s*iframe\b/i,
  /<\s*object\b/i,
  /<\s*embed\b/i,
  /<\s*svg\b/i,
  /javascript\s*:/i,
  /data\s*:\s*text\/html/i,
  /\bon[a-z]+\s*=/i,
];

export function containsUnsafeMarkup(value: unknown): boolean {
  if (typeof value === 'string') {
    return DANGEROUS_PATTERNS.some((pattern) => pattern.test(value));
  }
  if (Array.isArray(value)) {
    return value.some((item) => containsUnsafeMarkup(item));
  }
  if (value && typeof value === 'object') {
    return Object.values(value).some((v) => containsUnsafeMarkup(v));
  }
  return false;
}

export function validatePrePublish(scenario: Scenario): PrePublishCheckResult {
  const missingFields: string[] = [];

  if (!scenario.imageSourceRights || scenario.imageSourceRights.trim().length < 5) {
    missingFields.push('Nguồn và quyền sử dụng hình/sơ đồ');
  }
  if (
    scenario.originType !== 'gia_dinh_minh_hoa' &&
    scenario.originType !== 'dia_phuong_da_xac_minh'
  ) {
    missingFields.push('Trạng thái giả định hoặc địa phương đã xác minh');
  }
  if (!scenario.originLabel || scenario.originLabel.trim().length < 5) {
    missingFields.push('Nhãn nguồn gốc tình huống');
  }
  if (!scenario.answerBasis || scenario.answerBasis.trim().length < 10) {
    missingFields.push('Căn cứ đáp án đã kiểm chứng');
  }
  const hasFiveN =
    Boolean(scenario.n1Prompt?.trim()) &&
    Array.isArray(scenario.n2Cues) &&
    scenario.n2Cues.length >= 2 &&
    Array.isArray(scenario.n3ActionOptions) &&
    scenario.n3ActionOptions.length >= 2 &&
    Boolean(scenario.n3CorrectActionId) &&
    Boolean(scenario.n4CoreTakeaway?.trim()) &&
    Boolean(scenario.n5Variant?.prompt?.trim()) &&
    Array.isArray(scenario.n5Variant?.options) &&
    scenario.n5Variant.options.length >= 2;
  if (!hasFiveN) {
    missingFields.push('Nội dung đầy đủ 5 bước 5N (Nhìn – Nhận – Nghĩ – Ngấm – Nhớ)');
  }
  const hasRubrics =
    Array.isArray(scenario.rubrics) &&
    scenario.rubrics.length === 4 &&
    scenario.rubrics.every(
      (r) => r.level0?.trim() && r.level1?.trim() && r.level2?.trim()
    );
  if (!hasRubrics) {
    missingFields.push('Rubric 0–1–2 đầy đủ cho cả 4 năng lực');
  }
  if (!scenario.verifierName || scenario.verifierName.trim().length < 2) {
    missingFields.push('Người kiểm chứng học liệu');
  }
  if (!scenario.reviewedDate || !/^\d{4}-\d{2}-\d{2}$/.test(scenario.reviewedDate.trim())) {
    missingFields.push('Ngày rà soát (định dạng YYYY-MM-DD)');
  }
  if (!scenario.approverName || scenario.approverName.trim().length < 2) {
    missingFields.push('Người phê duyệt');
  }
  if (typeof scenario.version !== 'number' || scenario.version < 1) {
    missingFields.push('Số phiên bản hợp lệ (>= 1)');
  }

  return {
    valid: missingFields.length === 0,
    missingFields,
  };
}

const VALID_HAZARD_TYPES = new Set([
  'giao_lo_khuat',
  'xe_dung_che_tam_nhin',
  'mo_cua_xe',
  'cong_truong_dong',
  'mat_duong_tron',
  'chuyen_huong',
  'nguoi_di_bo',
]);

const VALID_LEVELS = new Set(['co_ban', 'trung_binh', 'nang_cao']);
const VALID_PRESETS = new Set([
  'intersection_blind',
  'parked_truck',
  'car_door',
  'school_gate',
  'wet_curve',
  'sudden_turn',
  'crosswalk_bus',
]);

export function validateAndSanitizeImportedJson(
  rawText: string,
  existingIds: string[],
  existingCodes: string[]
): JsonImportResult {
  const errors: string[] = [];

  if (!rawText || !rawText.trim()) {
    return { ok: false, errors: ['Nội dung JSON trống.'] };
  }

  const byteLength = new TextEncoder().encode(rawText).length;
  if (byteLength > MAX_IMPORT_BYTES) {
    return {
      ok: false,
      errors: [`Tệp vượt quá giới hạn an toàn (${Math.round(MAX_IMPORT_BYTES / 1024)} KB).`],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, errors: ['Cú pháp JSON không hợp lệ. Vui lòng kiểm tra lại dấu ngoặc và phẩy.'] };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errors: ['Dữ liệu nhập phải là một đối tượng JSON của một tình huống.'] };
  }

  if (containsUnsafeMarkup(parsed)) {
    return {
      ok: false,
      errors: [
        'Phát hiện mã HTML, JavaScript hoặc thẻ SVG không an toàn trong tệp nhập. Đã từ chối để bảo vệ ứng dụng.',
      ],
    };
  }

  const raw = parsed as Record<string, unknown>;

  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const code = typeof raw.code === 'string' ? raw.code.trim() : '';
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';

  if (!id || !/^[a-zA-Z0-9_-]{3,40}$/.test(id)) {
    errors.push('Trường "id" bắt buộc (3–40 ký tự chữ, số, gạch nối hoặc gạch dưới).');
  } else if (existingIds.includes(id)) {
    errors.push(`Mã định danh "${id}" đã tồn tại trong ngân hàng học liệu.`);
  }

  if (!code || code.length < 3 || code.length > 20) {
    errors.push('Trường "code" (mã tình huống, ví dụ TH-13) bắt buộc.');
  } else if (existingCodes.includes(code)) {
    errors.push(`Mã tình huống "${code}" bị trùng với tình huống đã có.`);
  }

  if (!title || title.length < 5) {
    errors.push('Trường "title" (tiêu đề) bắt buộc tối thiểu 5 ký tự.');
  }

  if (typeof raw.hazardType !== 'string' || !VALID_HAZARD_TYPES.has(raw.hazardType)) {
    errors.push('Trường "hazardType" không thuộc danh mục nhóm nguy cơ hợp lệ.');
  }

  if (typeof raw.level !== 'string' || !VALID_LEVELS.has(raw.level)) {
    errors.push('Trường "level" phải là "co_ban", "trung_binh" hoặc "nang_cao".');
  }

  if (typeof raw.contextSummary !== 'string' || raw.contextSummary.trim().length < 10) {
    errors.push('Trường "contextSummary" (bối cảnh) bắt buộc tối thiểu 10 ký tự.');
  }

  if (!Array.isArray(raw.n3ActionOptions) || raw.n3ActionOptions.length < 2) {
    errors.push('Trường "n3ActionOptions" phải có ít nhất 2 phương án xử lý.');
  }

  if (typeof raw.n3CorrectActionId !== 'string' || !raw.n3CorrectActionId.trim()) {
    errors.push('Trường "n3CorrectActionId" (ID đáp án định hướng) bắt buộc.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  // Always force imported content to DRAFT and strip self-declared publish/approval claims
  const safePreset =
    typeof raw.diagramPreset === 'string' && VALID_PRESETS.has(raw.diagramPreset)
      ? (raw.diagramPreset as Scenario['diagramPreset'])
      : 'intersection_blind';

  const toSafetyLevel = (val: unknown): 'safe' | 'partial' | 'dangerous' =>
    val === 'safe' || val === 'partial' || val === 'dangerous' ? val : 'partial';

  const safeActionOptions: Scenario['n3ActionOptions'] = (
    raw.n3ActionOptions as Array<Record<string, unknown>>
  ).map((opt, idx) => ({
    id: typeof opt.id === 'string' && opt.id.trim() ? opt.id.trim() : `opt_${idx + 1}`,
    label:
      typeof opt.label === 'string' && opt.label.trim()
        ? opt.label.trim()
        : String.fromCharCode(65 + idx),
    text: typeof opt.text === 'string' ? opt.text.trim() : `Phương án ${idx + 1}`,
    safetyLevel: toSafetyLevel(opt.safetyLevel),
  }));

  const safePredictionOptions: Scenario['n3PredictionOptions'] =
    Array.isArray(raw.n3PredictionOptions) && raw.n3PredictionOptions.length >= 2
      ? (raw.n3PredictionOptions as Array<Record<string, unknown>>).map((opt, idx) => ({
          id: typeof opt.id === 'string' && opt.id.trim() ? opt.id.trim() : `pred_${idx + 1}`,
          label:
            typeof opt.label === 'string' && opt.label.trim()
              ? opt.label.trim()
              : String.fromCharCode(65 + idx),
          text: typeof opt.text === 'string' ? opt.text.trim() : `Dự đoán ${idx + 1}`,
          safetyLevel: toSafetyLevel(opt.safetyLevel),
        }))
      : [
          {
            id: 'pred_safe',
            label: 'A',
            text: 'Có thể xuất hiện phương tiện hoặc người di chuyển bất ngờ từ vùng khuất.',
            safetyLevel: 'safe',
          },
          {
            id: 'pred_unsafe',
            label: 'B',
            text: 'Đường hoàn toàn vắng nên có thể giữ nguyên tốc độ.',
            safetyLevel: 'dangerous',
          },
        ];

  const defaultFeedback: Scenario['n4FeedbackByOption'] = {};
  const rawFeedbackMap =
    raw.n4FeedbackByOption && typeof raw.n4FeedbackByOption === 'object'
      ? (raw.n4FeedbackByOption as Record<string, Record<string, unknown>>)
      : null;

  for (const opt of safeActionOptions) {
    const rawFb: Record<string, unknown> | undefined = rawFeedbackMap?.[opt.id];
    defaultFeedback[opt.id] = {
      optionId: opt.id,
      headline:
        typeof rawFb?.headline === 'string' && rawFb.headline.trim()
          ? rawFb.headline.trim()
          : opt.id === raw.n3CorrectActionId
            ? 'Hướng xử lý ưu tiên giảm tốc và quan sát an toàn'
            : 'Cách xử lý này tiềm ẩn nguy cơ va chạm',
      sign:
        typeof rawFb?.sign === 'string'
          ? rawFb.sign.trim()
          : 'Tầm nhìn hoặc khoảng cách an toàn đang bị hạn chế.',
      risk:
        typeof rawFb?.risk === 'string'
          ? rawFb.risk.trim()
          : 'Không kịp xử lý khi có phương tiện/người xuất hiện.',
      reason:
        typeof rawFb?.reason === 'string'
          ? rawFb.reason.trim()
          : 'Cần xác minh căn cứ giao thông trước khi phát hành.',
      safeAction:
        typeof rawFb?.safeAction === 'string'
          ? rawFb.safeAction.trim()
          : 'Giảm tốc sớm, đi đúng phần đường, quan sát kỹ và chỉ đi tiếp khi đủ điều kiện an toàn.',
    };
  }

  const sanitized: Scenario = {
    id,
    code,
    title,
    pool:
      raw.pool === 'assessment_A' || raw.pool === 'assessment_B' || raw.pool === 'assessment_C'
        ? raw.pool
        : 'practice',
    hazardType: raw.hazardType as Scenario['hazardType'],
    level: raw.level as Scenario['level'],
    originType: 'gia_dinh_minh_hoa',
    originLabel:
      typeof raw.originLabel === 'string' && raw.originLabel.trim()
        ? raw.originLabel.trim()
        : 'Tình huống giả định nhập từ bản nháp, chưa kiểm chứng.',
    contextSummary: (raw.contextSummary as string).trim(),
    diagramPreset: safePreset,
    visualAltText:
      typeof raw.visualAltText === 'string' && raw.visualAltText.trim()
        ? raw.visualAltText.trim()
        : `Sơ đồ minh họa tình huống ${title}`,
    imageSourceRights:
      typeof raw.imageSourceRights === 'string' ? raw.imageSourceRights.trim() : '',
    answerBasis: typeof raw.answerBasis === 'string' ? raw.answerBasis.trim() : '',
    // Strip any self-declared approval/publish flags from imported JSON!
    status: 'draft',
    version: 1,
    verifierName: '',
    reviewedDate: '',
    approverName: '',
    demoStatusNote: 'Bản nháp nhập từ JSON — bắt buộc kiểm chứng và duyệt lại trước khi phát hành.',
    diagramZones:
      Array.isArray(raw.diagramZones) && raw.diagramZones.length > 0
        ? (raw.diagramZones as Scenario['diagramZones'])
        : [
            {
              id: 'zone_visible',
              label: 'Phần đường quan sát được phía trước',
              zoneType: 'visible',
              x: 180,
              y: 230,
              width: 140,
              height: 110,
              description: 'Khu vực người đi xe nhìn thấy trực tiếp.',
            },
            {
              id: 'zone_blind',
              label: 'Vùng khuất tầm nhìn sau vật cản',
              zoneType: 'blind_spot',
              x: 340,
              y: 110,
              width: 150,
              height: 110,
              description: 'Khu vực bị che khuất, chưa biết có phương tiện hay không.',
            },
          ],
    n1Prompt:
      typeof raw.n1Prompt === 'string' && raw.n1Prompt.trim()
        ? raw.n1Prompt.trim()
        : 'Quan sát sơ đồ tình huống và đánh dấu vùng nhìn thấy cùng vùng khuất tầm nhìn.',
    n1StaticImageNote:
      'Lưu ý: Sơ đồ tĩnh chỉ cho biết vị trí tương đối và vùng che khuất, không thể suy ra tốc độ chính xác của phương tiện.',
    n2Cues:
      Array.isArray(raw.n2Cues) && raw.n2Cues.length >= 2
        ? (raw.n2Cues as Scenario['n2Cues'])
        : [
            {
              id: 'cue_1',
              text: 'Có vật cản hoặc yếu tố hạn chế tầm nhìn trên sơ đồ.',
              category: 'observed',
              isKeyHazard: true,
            },
            {
              id: 'cue_2',
              text: 'Chưa biết phía sau vùng khuất có xe hoặc người đang tới hay không.',
              category: 'unknown',
              isKeyHazard: true,
            },
          ],
    n2Hint:
      typeof raw.n2Hint === 'string' && raw.n2Hint.trim()
        ? raw.n2Hint.trim()
        : 'Hãy phân biệt rõ điều em nhìn thấy trực tiếp và điều chưa thể thấy sau vật cản.',
    n3PredictionPrompt:
      typeof raw.n3PredictionPrompt === 'string' && raw.n3PredictionPrompt.trim()
        ? raw.n3PredictionPrompt.trim()
        : 'Theo em, diễn biến nguy cơ nào có thể xảy ra trong vài giây tới?',
    n3PredictionOptions: safePredictionOptions,
    n3CorrectPredictionId:
      typeof raw.n3CorrectPredictionId === 'string' && raw.n3CorrectPredictionId.trim()
        ? raw.n3CorrectPredictionId.trim()
        : safePredictionOptions[0].id,
    n3ActionPrompt:
      typeof raw.n3ActionPrompt === 'string' && raw.n3ActionPrompt.trim()
        ? raw.n3ActionPrompt.trim()
        : 'Em chọn cách xử lý nào phù hợp và an toàn nhất?',
    n3ActionOptions: safeActionOptions,
    n3CorrectActionId: (raw.n3CorrectActionId as string).trim(),
    n3ConditionPrompt:
      typeof raw.n3ConditionPrompt === 'string' && raw.n3ConditionPrompt.trim()
        ? raw.n3ConditionPrompt.trim()
        : 'Cần những điều kiện gì để thực hiện cách xử lý đó an toàn?',
    n4CoreTakeaway:
      typeof raw.n4CoreTakeaway === 'string' && raw.n4CoreTakeaway.trim()
        ? raw.n4CoreTakeaway.trim()
        : 'Không chủ quan trước những vùng chưa quan sát được trên đường quen.',
    n4FeedbackByOption: defaultFeedback,
    n4ReflectionPrompt:
      typeof raw.n4ReflectionPrompt === 'string' && raw.n4ReflectionPrompt.trim()
        ? raw.n4ReflectionPrompt.trim()
        : 'Hãy diễn đạt lại bằng lời của em: vì sao cách xử lý an toàn giúp tránh nguy cơ trong tình huống này?',
    n5Variant:
      raw.n5Variant && typeof raw.n5Variant === 'object'
        ? (raw.n5Variant as Scenario['n5Variant'])
        : {
            id: `${id}_var`,
            title: `Biến thể luyện lại: ${title}`,
            changedFactor: 'Điều kiện tầm nhìn hoặc mật độ người tham gia giao thông thay đổi.',
            prompt: 'Khi có thêm yếu tố cản trở tầm nhìn, em sẽ điều chỉnh cách đi như thế nào?',
            options: safeActionOptions.slice(0, 3),
            correctOptionId: (raw.n3CorrectActionId as string).trim(),
            explanation: 'Cần giảm tốc sớm hơn và quan sát kỹ lại toàn bộ vùng xung đột trước khi đi tiếp.',
          },
    rubrics:
      Array.isArray(raw.rubrics) && raw.rubrics.length === 4
        ? (raw.rubrics as Scenario['rubrics'])
        : [
            {
              competency: 'nhanDien',
              level0: 'Không nhận ra vùng khuất hoặc dấu hiệu nguy cơ chính.',
              level1: 'Nhận ra một phần dấu hiệu nhưng chưa phân biệt điều quan sát được và điều chưa biết.',
              level2: 'Nhận diện đủ dấu hiệu nguy cơ và phân biệt rõ điều đã thấy với điều chưa biết.',
            },
            {
              competency: 'duDoan',
              level0: 'Cho rằng không có nguy cơ phát sinh.',
              level1: 'Dự đoán chung chung, chưa nêu khả năng xung đột cụ thể.',
              level2: 'Dự đoán sát diễn biến nguy cơ từ vùng khuất hoặc hành vi bất ngờ.',
            },
            {
              competency: 'luaChon',
              level0: 'Chọn hành vi nguy hiểm (tăng tốc, nhô đầu xe, thiếu quan sát).',
              level1: 'Chọn hành vi giảm rủi ro một phần nhưng còn thiếu bước quan sát/nhường đường.',
              level2: 'Chọn đúng phương án an toàn: giảm tốc sớm, quan sát, đi đúng phần đường và nhường đường.',
            },
            {
              competency: 'giaiThich',
              level0: 'Không giải thích được hoặc giải thích sai bản chất an toàn.',
              level1: 'Giải thích đúng hướng nhưng chưa gắn với dấu hiệu nguy cơ cụ thể.',
              level2: 'Diễn đạt rõ bằng lời của mình mối liên hệ dấu hiệu → nguy cơ → hành động an toàn.',
            },
          ],
  };

  return { ok: true, scenario: sanitized, errors: [] };
}

/**
 * Neutralize CSV formula injection (=, +, -, @, tab, CR) and quote safely per RFC 4180.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return '""';
  }
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  const escaped = text.replace(/"/g, '""');
  return `"${escaped}"`;
}
