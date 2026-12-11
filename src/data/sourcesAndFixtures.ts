import type {
  AssessmentScore,
  Attempt,
  ContentVersion,
  LearnerAlias,
  ReviewRecord,
  SourceRecord,
} from '../types/domain';
import { INITIAL_ASSESSMENT_SCENARIOS } from './assessments';
import { INITIAL_PRACTICE_SCENARIOS } from './scenarios';

export const INITIAL_SOURCES: SourceRecord[] = [
  {
    id: 'src_the_le',
    title: 'Thể lệ Cuộc thi Sáng kiến An toàn giao thông Việt Nam',
    url: 'https://sangkienatgt.dantri.com.vn/the-le',
    category: 'the_le',
    scope: 'Đối chiếu quy định, chủ đề 3 (Học đường – Học từ đường) và yêu cầu hồ sơ tham dự.',
    checkedDate: 'Cần xác minh trực tiếp',
    verificationStatus: 'can_xac_minh_truc_tiep',
    licenseOrOriginNote:
      'Đường dẫn tham chiếu do tác giả cung cấp; cần kiểm tra hiệu lực trực tiếp trước khi nộp hồ sơ chính thức.',
  },
  {
    id: 'src_vb_giao_thong',
    title: 'Văn bản hợp nhất pháp luật về trật tự, an toàn giao thông đường bộ (55/VBHN-VPQH)',
    url: 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/55-vbhn-vpqh.pdf',
    category: 'phap_luat',
    scope: 'Đối chiếu căn cứ quy tắc giao thông, nhường đường, phân loại phương tiện và điều kiện điều khiển xe của lứa tuổi THCS.',
    checkedDate: 'Cần xác minh trực tiếp',
    verificationStatus: 'can_xac_minh_truc_tiep',
    licenseOrOriginNote:
      'Không tự suy diễn phân loại xe chỉ từ tên gọi "xe điện"; phải kiểm chứng đặc tính kỹ thuật và hiệu lực văn bản gốc.',
  },
  {
    id: 'src_luat_bvdlcn',
    title: 'Luật Bảo vệ dữ liệu cá nhân (Luật số 91/2025/QH15)',
    url: 'https://congbao.chinhphu.vn/van-ban/luat-so-91-2025-qh15-45578/57730.htm',
    category: 'du_lieu',
    scope: 'Tham chiếu căn cứ bảo vệ dữ liệu học sinh khi chuyển từ bản demo giả định sang thí điểm có mã gán danh tính.',
    checkedDate: 'Cần xác minh trực tiếp',
    verificationStatus: 'can_xac_minh_truc_tiep',
    licenseOrOriginNote:
      'Bản demo không thu thập dữ liệu cá nhân thật và không tự tuyên bố đã tuân thủ đầy đủ pháp luật; nhà trường phải rà soát trước thí điểm.',
  },
  {
    id: 'src_google_terms',
    title: 'Điều khoản sử dụng Google AI Studio',
    url: 'https://aistudio.google.com/docs/terms',
    category: 'cong_cu',
    scope: 'Tham chiếu quy định sử dụng công cụ biên soạn bên ngoài của giáo viên (không nhúng API AI vào bản học sinh).',
    checkedDate: 'Cần xác minh trực tiếp',
    verificationStatus: 'can_xac_minh_truc_tiep',
    licenseOrOriginNote: 'Ứng dụng demo chạy độc lập ngoại tuyến, không gọi API AI trực tiếp.',
  },
  {
    id: 'src_build_mode',
    title: 'Hướng dẫn AI Studio Build Mode',
    url: 'https://aistudio.google.com/docs/aistudio-build-mode',
    category: 'cong_cu',
    scope: 'Tham chiếu quy trình dựng mã nguồn ứng dụng web thử nghiệm.',
    checkedDate: 'Cần xác minh trực tiếp',
    verificationStatus: 'can_xac_minh_truc_tiep',
    licenseOrOriginNote: 'Tài liệu kỹ thuật tham khảo.',
  },
  {
    id: 'src_svg_assets',
    title: 'Bộ sơ đồ SVG tình huống giao thông giả định & biểu tượng 5N SafeSchool AI',
    url: 'Nội bộ ứng dụng (tự biên soạn mã SVG)',
    category: 'tai_san',
    scope: 'Sơ đồ đường đi học giả định, 7 mẫu sơ đồ tình huống giao thông và bộ biểu tượng nhận diện.',
    checkedDate: '2026-03-18',
    verificationStatus: 'tai_san_tu_tao',
    licenseOrOriginNote:
      'Tự dựng hoàn toàn bằng SVG trong dự án; không sử dụng ảnh thật trường học, không dùng logo tổ chức ngoài khi chưa có quyền.',
  },
];

export const INITIAL_CONTENT_VERSIONS: ContentVersion[] = INITIAL_PRACTICE_SCENARIOS.map((sc) => ({
  id: `ver_${sc.id}_v${sc.version}`,
  scenarioId: sc.id,
  version: sc.version,
  status: sc.status,
  editedBy: sc.verifierName || 'Biên soạn bản nháp demo',
  editedAt: sc.reviewedDate ? `${sc.reviewedDate}T08:00:00.000Z` : '2026-03-18T08:00:00.000Z',
  summary:
    sc.status === 'published'
      ? 'Khởi tạo học liệu giả định mẫu trong bản thử nghiệm cục bộ.'
      : 'Khởi tạo bản nháp/chờ duyệt để minh họa quy trình kiểm duyệt.',
  snapshotTitle: sc.title,
}));

export const INITIAL_REVIEW_RECORDS: ReviewRecord[] = [
  {
    id: 'revrec_th01_1',
    scenarioId: 'sc_th01',
    version: 1,
    reviewerName: 'Lê Xuân Dương (Quy trình demo)',
    action: 'publish',
    note: 'Phát hành tình huống mẫu TH-01 (Giao lộ khuất tầm nhìn) phục vụ kiểm thử luồng 5N.',
    timestamp: '2026-03-15T09:00:00.000Z',
  },
  {
    id: 'revrec_th11_1',
    scenarioId: 'sc_th11',
    version: 1,
    reviewerName: 'Giáo viên biên soạn (Demo)',
    action: 'submit_review',
    note: 'Gửi kiểm duyệt tình huống rẽ trái lúc chập tối; đang chờ người duyệt xác nhận.',
    timestamp: '2026-03-18T10:30:00.000Z',
  },
];

export const INITIAL_LEARNER_ALIASES: LearnerAlias[] = [
  {
    id: 'HS-DEMO-01',
    aliasCode: 'HS-DEMO-01',
    gradeLabel: 'Khối 7 (Mã giả định)',
    createdAt: '2026-03-15T08:00:00.000Z',
  },
  {
    id: 'HS-DEMO-02',
    aliasCode: 'HS-DEMO-02',
    gradeLabel: 'Khối 8 (Mã giả định)',
    createdAt: '2026-03-15T08:00:00.000Z',
  },
  {
    id: 'HS-DEMO-03',
    aliasCode: 'HS-DEMO-03',
    gradeLabel: 'Khối 9 (Mã giả định)',
    createdAt: '2026-03-15T08:00:00.000Z',
  },
];

export const SIXTY_SECOND_CHECKLIST_ITEMS = [
  {
    id: 'chk_helmet',
    group: 'Trang bị cá nhân',
    label: 'Đội mũ bảo hiểm vừa cỡ, cài quai chắc chắn đúng quy cách (với xe đạp điện/xe máy điện phù hợp lứa tuổi theo quy định).',
  },
  {
    id: 'chk_brakes',
    group: 'Kiểm tra xe',
    label: 'Bóp thử cả hai tay phanh trước và sau, chắc chắn phanh ăn đều, không kẹt hay lỏng dây.',
  },
  {
    id: 'chk_tires_lights',
    group: 'Kiểm tra xe',
    label: 'Kiểm tra lốp đủ hơi, chuông/còi kêu rõ, đèn và miếng phản quang sạch sẽ khi đi sáng sớm hoặc chập tối.',
  },
  {
    id: 'chk_clothes',
    group: 'Trang bị cá nhân',
    label: 'Gọn gàng quần áo, quai ba lô, dây giày và áo mưa để không vướng vào bánh xe hoặc tay lái.',
  },
  {
    id: 'chk_phone_away',
    group: 'Tập trung an toàn',
    label: 'Cất điện thoại và tai nghe vào cặp — tuyệt đối không xem màn hình hay thao tác ứng dụng khi đang điều khiển xe.',
  },
  {
    id: 'chk_route_mindset',
    group: 'Tâm thế 5N',
    label: 'Nhớ quy tắc "Đường quen – Không chủ quan": giảm tốc sớm tại cổng trường, giao lộ khuất và điểm sang đường.',
  },
];

export const SIX_INITIATIVE_MODULES = [
  {
    id: 'mod_map',
    name: '1. Bản đồ đường quen',
    status: 'Đã chạy (bản minh họa SVG giả định)',
    description:
      'Sơ đồ tuyến đường đi học giả định kèm chế độ danh sách tương đương, tìm kiếm/lọc theo nhóm nguy cơ và chỉ hiển thị tình huống đã phát hành.',
  },
  {
    id: 'mod_ai_eye',
    name: '2. Mắt nhìn AI',
    status: 'Hỗ trợ quy trình giáo viên (thủ công)',
    description:
      'Biểu mẫu soạn yêu cầu phân tích tư liệu không chứa dữ liệu cá nhân, sao chép câu lệnh dùng bên ngoài, nhập bản nháp và kiểm chứng nguồn. Không gọi AI trực tiếp trong app.',
  },
  {
    id: 'mod_5n',
    name: '3. Thử thách 5N',
    status: 'Đã chạy đầy đủ luồng 5N',
    description:
      'Trải nghiệm tương tác 5 bước Nhìn – Nhận – Nghĩ – Ngấm – Nhớ, lưu bài dở, phản hồi chuẩn bị sẵn, bài biến thể và tách riêng lần đầu với lần luyện lại.',
  },
  {
    id: 'mod_60s',
    name: '4. 60 giây an toàn',
    status: 'Đã chạy (checklist bổ sung + phiếu in)',
    description:
      'Danh mục tự kiểm tra nhanh trước khi xuất phát, hỗ trợ in phiếu giấy. Không coi tích đủ ô là chứng nhận phương tiện hay hành trình an toàn.',
  },
  {
    id: 'mod_ai_assistant',
    name: '5. Trợ lý AI giao thông học đường',
    status: 'Hỗ trợ quy trình giáo viên (thủ công)',
    description:
      'Mẫu câu lệnh biên soạn phản hồi 5N và rubric cho giáo viên trưởng thành kiểm chứng trước khi nhập học liệu tĩnh. Học sinh không truy cập công cụ AI.',
  },
  {
    id: 'mod_passport',
    name: '6. Hộ chiếu năng lực ATGT',
    status: 'Đã chạy (dữ liệu cục bộ minh họa)',
    description:
      'Theo dõi 4 năng lực (Nhận diện, Dự đoán, Lựa chọn, Giải thích), mục chờ giáo viên chấm, quy tắc gợi ý ôn tập minh bạch và lịch đo T0/T1/T2.',
  },
];

/**
 * Separate, explicitly labeled test fixture dataset for verifying T0/T1/T2 paired progress reports.
 * NEVER loaded by default — reports start cleanly empty until user runs lessons or explicitly loads this test fixture!
 */
export function buildLabeledTestFixture(): {
  attempts: Attempt[];
  scores: AssessmentScore[];
} {
  const attempts: Attempt[] = [];
  const scores: AssessmentScore[] = [];
  const setsById = {
    A: INITIAL_ASSESSMENT_SCENARIOS.filter((s) => s.pool === 'assessment_A'),
    B: INITIAL_ASSESSMENT_SCENARIOS.filter((s) => s.pool === 'assessment_B'),
    C: INITIAL_ASSESSMENT_SCENARIOS.filter((s) => s.pool === 'assessment_C'),
  };

  const makeCell = (val: 0 | 1 | 2, ts: string) => ({
    kind: 'scored' as const,
    value: val,
    source: 'teacher' as const,
    graderName: 'Fixture kiểm thử (Minh họa)',
    reason: 'Dữ liệu kiểm thử tách biệt để xác minh công thức tính điểm',
    updatedAt: ts,
  });

  // HS-DEMO-01: Complete valid T0 (Set A, 24 cells all 1 -> 50/100), Complete valid T1 (Set B, 36/48 -> 75/100), Complete valid T2 (Set C, 42/48 -> 87.5/100)
  const addFullSet = (
    aliasId: string,
    tp: 'T0' | 'T1' | 'T2',
    setId: 'A' | 'B' | 'C',
    pattern: [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2],
    ts: string,
    missingLastCell?: boolean
  ) => {
    const list = setsById[setId];
    list.forEach((sc, idx) => {
      const attId = `fx_${aliasId}_${tp}_${sc.id}`;
      attempts.push({
        id: attId,
        learnerAliasId: aliasId,
        scenarioId: sc.id,
        scenarioCode: sc.code,
        contentVersion: sc.version,
        mode: 'assessment',
        attemptNumber: 1,
        isFirstAttempt: true,
        assessmentTimepoint: tp,
        assessmentSetId: setId,
        status: 'submitted',
        currentStep: 5,
        answers: {
          n1SelectedZoneIds: [sc.diagramZones[1]?.id || ''],
          n2SelectedCueIds: sc.n2Cues.filter((c) => c.isKeyHazard).map((c) => c.id),
          n2EvidenceNote: 'Dữ liệu kiểm thử fixture.',
          n3PredictionOptionId: sc.n3CorrectPredictionId,
          n3ActionOptionId: sc.n3CorrectActionId,
          n3ActionOptionOrder: sc.n3ActionOptions.map((o) => o.id),
          n3ConditionNote: 'Giảm tốc và quan sát.',
          n4OwnWordsReflection: 'Giải thích mẫu trong bộ dữ liệu kiểm thử.',
          n5VariantOptionId: sc.n5Variant.correctOptionId,
        },
        startedAt: ts,
        updatedAt: ts,
        submittedAt: ts,
        locked: true,
        isDemoFixture: true,
      });

      const isMissingHere = Boolean(missingLastCell && idx === list.length - 1);
      scores.push({
        id: `score_${attId}`,
        attemptId: attId,
        learnerAliasId: aliasId,
        scenarioId: sc.id,
        scenarioCode: sc.code,
        contentVersion: sc.version,
        mode: 'assessment',
        assessmentTimepoint: tp,
        assessmentSetId: setId,
        cells: {
          nhanDien: makeCell(pattern[0], ts),
          duDoan: makeCell(pattern[1], ts),
          luaChon: makeCell(pattern[2], ts),
          giaiThich: isMissingHere
            ? { kind: 'pending', reason: 'Ô chờ chấm trong fixture để kiểm thử loại cặp thiếu' }
            : makeCell(pattern[3], ts),
        },
        flaggedForSecondGrading: idx === 0,
        updatedAt: ts,
        isDemoFixture: true,
      });
    });
  };

  // HS-DEMO-01: T0 = 24/48 (50.0), T1 = 36/48 (75.0), T2 = 42/48 (87.5)
  addFullSet('HS-DEMO-01', 'T0', 'A', [1, 1, 1, 1], '2026-03-01T08:00:00.000Z');
  addFullSet('HS-DEMO-01', 'T1', 'B', [2, 1, 2, 1], '2026-03-28T08:00:00.000Z');
  addFullSet('HS-DEMO-01', 'T2', 'C', [2, 2, 2, 1], '2026-04-12T08:00:00.000Z');

  // HS-DEMO-02: T0 = 30/48 (62.5), T1 = 48/48 (100.0), T2 = incomplete (1 pending cell -> excluded from T2-T1 pair!)
  addFullSet('HS-DEMO-02', 'T0', 'B', [1, 1, 2, 1], '2026-03-01T08:30:00.000Z');
  addFullSet('HS-DEMO-02', 'T1', 'A', [2, 2, 2, 2], '2026-03-28T08:30:00.000Z');
  addFullSet('HS-DEMO-02', 'T2', 'C', [2, 2, 2, 2], '2026-04-12T08:30:00.000Z', true);

  return { attempts, scores };
}
