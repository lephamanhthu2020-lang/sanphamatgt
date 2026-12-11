export type HazardType =
  | 'giao_lo_khuat'
  | 'xe_dung_che_tam_nhin'
  | 'mo_cua_xe'
  | 'cong_truong_dong'
  | 'mat_duong_tron'
  | 'chuyen_huong'
  | 'nguoi_di_bo';

export type LearningLevel = 'co_ban' | 'trung_binh' | 'nang_cao';

export type ContentStatus = 'draft' | 'pending_review' | 'approved' | 'published' | 'revoked';

export type OriginType = 'gia_dinh_minh_hoa' | 'dia_phuong_da_xac_minh';

export type CompetencyKey = 'nhanDien' | 'duDoan' | 'luaChon' | 'giaiThich';

export type RubricScoreValue = 0 | 1 | 2;

export type CellScoreState =
  | { kind: 'scored'; value: RubricScoreValue; source: 'auto' | 'teacher'; graderName?: string; reason?: string; updatedAt: string }
  | { kind: 'pending'; reason: string }
  | { kind: 'missing'; reason: string };

export interface DiagramZone {
  id: string;
  label: string;
  zoneType: 'visible' | 'blind_spot' | 'observation_point';
  x: number;
  y: number;
  width: number;
  height: number;
  description: string;
}

export interface HazardCueItem {
  id: string;
  text: string;
  category: 'observed' | 'unknown';
  isKeyHazard: boolean;
}

export interface ChoiceOption {
  id: string;
  label: string;
  text: string;
  safetyLevel: 'safe' | 'partial' | 'dangerous';
}

export interface OptionFeedback {
  optionId: string;
  headline: string;
  sign: string;
  risk: string;
  reason: string;
  safeAction: string;
  warningNote?: string;
}

export interface CompetencyRubric {
  competency: CompetencyKey;
  level0: string;
  level1: string;
  level2: string;
}

export interface VariantQuestion {
  id: string;
  title: string;
  changedFactor: string;
  prompt: string;
  options: ChoiceOption[];
  correctOptionId: string;
  explanation: string;
}

export interface MapPinPosition {
  x: number;
  y: number;
  zoneName: string;
  shortLabel: string;
}

export interface Scenario {
  id: string;
  code: string;
  title: string;
  pool: 'practice' | 'assessment_A' | 'assessment_B' | 'assessment_C';
  hazardType: HazardType;
  level: LearningLevel;
  originType: OriginType;
  originLabel: string;
  contextSummary: string;
  diagramPreset:
    | 'intersection_blind'
    | 'parked_truck'
    | 'car_door'
    | 'school_gate'
    | 'wet_curve'
    | 'sudden_turn'
    | 'crosswalk_bus';
  visualAltText: string;
  imageSourceRights: string;
  answerBasis: string;
  mapPin?: MapPinPosition;
  status: ContentStatus;
  version: number;
  verifierName: string;
  reviewedDate: string;
  approverName: string;
  demoStatusNote: string;
  revocationReason?: string;
  isStandardized?: boolean;
  diagramZones: DiagramZone[];
  n1Prompt: string;
  n1StaticImageNote: string;
  n2Cues: HazardCueItem[];
  n2Hint: string;
  n3PredictionPrompt: string;
  n3PredictionOptions: ChoiceOption[];
  n3CorrectPredictionId: string;
  n3ActionPrompt: string;
  n3ActionOptions: ChoiceOption[];
  n3CorrectActionId: string;
  n3ConditionPrompt: string;
  n4CoreTakeaway: string;
  n4FeedbackByOption: Record<string, OptionFeedback>;
  n4ReflectionPrompt: string;
  n5Variant: VariantQuestion;
  rubrics: CompetencyRubric[];
}

export interface ContentVersion {
  id: string;
  scenarioId: string;
  version: number;
  status: ContentStatus;
  editedBy: string;
  editedAt: string;
  summary: string;
  revocationReason?: string;
  snapshotTitle: string;
}

export interface SourceRecord {
  id: string;
  title: string;
  url: string;
  category: 'the_le' | 'phap_luat' | 'du_lieu' | 'cong_cu' | 'tai_san';
  scope: string;
  checkedDate: string;
  verificationStatus: 'can_xac_minh_truc_tiep' | 'tai_san_tu_tao' | 'ghi_nhan_tham_chieu';
  licenseOrOriginNote: string;
}

export interface ReviewRecord {
  id: string;
  scenarioId: string;
  version: number;
  reviewerName: string;
  action: 'submit_review' | 'approve' | 'publish' | 'revoke' | 'create_draft';
  note: string;
  timestamp: string;
}

export interface LearnerAlias {
  id: string;
  aliasCode: string;
  gradeLabel: string;
  createdAt: string;
  isDemoFixture?: boolean;
}

export type AssessmentTimepoint = 'T0' | 'T1' | 'T2';
export type AssessmentSetId = 'A' | 'B' | 'C';

export interface Assignment {
  id: string;
  learnerAliasId: string;
  orderPair: 'A_to_B' | 'B_to_A';
  t0Set: 'A' | 'B';
  t1Set: 'A' | 'B';
  t2Set: 'C';
  t0Week: string;
  t1Week: string;
  t2Week: string;
  assignedAt: string;
  note: string;
}

export interface FiveNAnswers {
  n1SelectedZoneIds: string[];
  n1SavedAt?: string;
  n2SelectedCueIds: string[];
  n2EvidenceNote: string;
  n2SavedAt?: string;
  n2HintViewed?: boolean;
  n3PredictionOptionId: string;
  n3ActionOptionId: string;
  n3ActionOptionOrder: string[];
  n3ConditionNote: string;
  n3SavedAt?: string;
  n4OwnWordsReflection: string;
  n4SavedAt?: string;
  n5VariantOptionId: string;
  n5SubmittedAt?: string;
}

export interface Attempt {
  id: string;
  learnerAliasId: string;
  scenarioId: string;
  scenarioCode: string;
  contentVersion: number;
  mode: 'practice' | 'assessment' | 'review';
  attemptNumber: number;
  isFirstAttempt: boolean;
  assessmentTimepoint?: AssessmentTimepoint;
  assessmentSetId?: AssessmentSetId;
  status: 'in_progress' | 'submitted' | 'missing_error';
  missingReason?: string;
  currentStep: 1 | 2 | 3 | 4 | 5;
  answers: FiveNAnswers;
  startedAt: string;
  updatedAt: string;
  submittedAt?: string;
  locked: boolean;
  isDemoFixture?: boolean;
}

export interface AssessmentScore {
  id: string;
  attemptId: string;
  learnerAliasId: string;
  scenarioId: string;
  scenarioCode: string;
  contentVersion: number;
  mode: 'practice' | 'assessment' | 'review';
  assessmentTimepoint?: AssessmentTimepoint;
  assessmentSetId?: AssessmentSetId;
  cells: Record<CompetencyKey, CellScoreState>;
  flaggedForSecondGrading: boolean;
  secondGraderName?: string;
  secondGraderCells?: Partial<Record<CompetencyKey, RubricScoreValue>>;
  secondGraderNote?: string;
  secondGradedAt?: string;
  reconciled?: boolean;
  reconciledBy?: string;
  reconciledAt?: string;
  updatedAt: string;
  isDemoFixture?: boolean;
}

export interface ReviewSchedule {
  id: string;
  learnerAliasId: string;
  scenarioId: string;
  targetStep?: 'N1_N2' | 'N3' | 'N4';
  reasonRule: string;
  teacherOverrideNote?: string;
  status: 'pending' | 'completed';
  assignedAt: string;
  completedAt?: string;
  isDemoFixture?: boolean;
}

export interface OfflinePackMeta {
  packVersion: string;
  downloadedAt: string;
  lastReviewedDate: string;
  byteSize: number;
  scenarioIds: string[];
  scenarioCount: number;
  updateMethodNote: string;
}

export interface AppSettings {
  reviewThresholdScore: number;
  activeLearnerAliasId: string;
  previewRole: 'student' | 'teacher';
  assessmentSetsReviewed: Record<AssessmentSetId, boolean>;
  fixtureLoaded: boolean;
}

export interface SafetyChecklistState {
  checkedIds: string[];
  updatedAt: string;
}

export const HAZARD_TYPE_LABELS: Record<HazardType, string> = {
  giao_lo_khuat: 'Giao lộ khuất tầm nhìn',
  xe_dung_che_tam_nhin: 'Xe dừng che tầm nhìn',
  mo_cua_xe: 'Mở cửa xe bất ngờ',
  cong_truong_dong: 'Cổng trường đông đúc',
  mat_duong_tron: 'Mặt đường trơn trượt',
  chuyen_huong: 'Chuyển hướng đột ngột',
  nguoi_di_bo: 'Người đi bộ qua đường',
};

export const LEVEL_LABELS: Record<LearningLevel, string> = {
  co_ban: 'Cơ bản',
  trung_binh: 'Trung bình',
  nang_cao: 'Nâng cao',
};

export const STATUS_LABELS: Record<ContentStatus, string> = {
  draft: 'Nháp',
  pending_review: 'Chờ duyệt',
  approved: 'Đã duyệt (quy trình demo)',
  published: 'Đã phát hành',
  revoked: 'Đã thu hồi',
};

export const COMPETENCY_LABELS: Record<CompetencyKey, string> = {
  nhanDien: 'Nhận diện nguy cơ',
  duDoan: 'Dự đoán diễn biến',
  luaChon: 'Lựa chọn xử lý',
  giaiThich: 'Giải thích căn cứ',
};
