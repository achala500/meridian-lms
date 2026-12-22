export type RoleTier =
  | 'SUPER_ADMIN'
  | 'ACADEMY_DIRECTOR'
  | 'PROVINCIAL_COORDINATOR'
  | 'CENTER_HEAD'
  | 'SUBJECT_LEAD'
  | 'MARKING_PANELIST'
  | 'HALL_INVIGILATOR'
  | 'PARENT_GUARDIAN'
  | 'STUDENT';

export const ROLE_RANK: Record<RoleTier, number> = {
  SUPER_ADMIN: 100,
  ACADEMY_DIRECTOR: 90,
  PROVINCIAL_COORDINATOR: 80,
  CENTER_HEAD: 70,
  SUBJECT_LEAD: 65,
  MARKING_PANELIST: 50,
  HALL_INVIGILATOR: 40,
  PARENT_GUARDIAN: 20,
  STUDENT: 10,
};

export const STAFF_ROLES: RoleTier[] = [
  'SUPER_ADMIN',
  'ACADEMY_DIRECTOR',
  'PROVINCIAL_COORDINATOR',
  'CENTER_HEAD',
  'SUBJECT_LEAD',
  'MARKING_PANELIST',
  'HALL_INVIGILATOR',
];

export type CurriculumId = 'SL_AL' | 'SL_OL' | 'EDEXCEL' | 'CAMBRIDGE';
export type StreamId =
  | 'PHYSICAL_SCIENCE'
  | 'BIOLOGICAL_SCIENCE'
  | 'TECHNOLOGY'
  | 'COMMERCE'
  | 'ARTS'
  | 'OL_GENERAL'
  | 'INTERNATIONAL';

export type PaperMode = 'NORMAL' | 'SPLIT' | 'ALT_SESSION' | 'COMBINED_SPLIT';

export type PaperStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'OPENING_SOON'
  | 'LIVE'
  | 'CLOSED'
  | 'MARKING'
  | 'QA_AUDIT'
  | 'RELEASED'
  | 'REGRADE_OPEN';

export type DayCode = 'Mo' | 'Tu' | 'We' | 'Th' | 'Fr' | 'Sa' | 'Su';

export type VerificationStatus = 'UNSUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type AccountStatus = 'ACTIVE' | 'PROVISIONAL' | 'SUSPENDED';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  photoFileId?: string;
  studentId?: string;
  nic?: string;
  nicFrontFileId?: string;
  nicBackFileId?: string;
  phone?: string;
  phoneVerified?: boolean;
  provinceId?: string;
  districtId?: string;
  school?: string;
  batchYear?: string;
  stream?: StreamId;
  curriculum?: CurriculumId;
  centerId?: string;
  address?: string;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
  accountStatus: AccountStatus;
  rewardPoints: number;
  language?: 'en' | 'si' | 'ta';
  createdAt: string;
  updatedAt: string;
}

export interface StaffRoleRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: RoleTier;
  provinceIds: string[];
  centerIds: string[];
  subjectIds: string[];
  linkedStudentUids: string[];
  ratePerScriptLkr: number;
  active: boolean;
  assignedBy: string;
  updatedAt: string;
}

export interface ProvinceDef {
  id: string;
  name: string;
  nameSi: string;
}

export interface DistrictDef {
  id: string;
  name: string;
  nameSi: string;
  provinceId: string;
  lat: number;
  lng: number;
  svgX: number;
  svgY: number;
}

export interface ExamCenter {
  id: string;
  name: string;
  city: string;
  districtId: string;
  provinceId: string;
  address: string;
  phone: string;
  telegramHandle: string;
  mapsUrl: string;
  openDays: DayCode[];
  slots: string[];
  capacity: number;
  active: boolean;
}

export interface SubjectDef {
  id: string;
  code: string;
  name: string;
  nameSi: string;
  curriculum: CurriculumId;
  streams: StreamId[];
  color: string;
  nationalMean: number;
  nationalStdDev: number;
}

export interface LessonItem {
  id: string;
  monthKey: string;
  title: string;
  kind: 'LIVE' | 'RECORDING' | 'TUTE' | 'STUDY_PACK' | 'FREE_TUTE';
  durationMinutes?: number;
  scheduledAt?: string;
  joinUrl?: string;
  fileId?: string;
  requiresPaperId?: string;
}

export interface CourseRecord {
  id: string;
  title: string;
  titleSi: string;
  subjectId: string;
  curriculum: CurriculumId;
  batchYear: string;
  teacherName: string;
  teacherRole: string;
  classType: 'THEORY' | 'REVISION' | 'PAPER' | 'PRACTICAL' | 'PACK';
  deliveryMode: 'HYBRID' | 'ONLINE' | 'PHYSICAL';
  monthlyFeeLkr: number;
  bundleFeeLkr: number;
  isFree: boolean;
  isPublic: boolean;
  published: boolean;
  summary: string;
  telegramHandle?: string;
  lessons?: LessonItem[];
  updatedAt: string;
}

export interface PaperRubricItem {
  id: string;
  label: string;
  maxMarks: number;
  criteria: string;
}

export interface PaperSessionWindow {
  id: string;
  label: string;
  centerId?: string;
  opensAt: string;
  closesAt: string;
}

export interface PaperRecord {
  id: string;
  courseId: string;
  subjectId: string;
  title: string;
  titleSi?: string;
  mode: PaperMode;
  status: PaperStatus;
  isPublicPaper: boolean;
  isPublic: boolean;
  monthKey: string;
  batchYear: string;
  durationMinutes: number;
  mcqCount: number;
  mcqMaxMarks: number;
  partTwoMaxMarks: number;
  markerRateLkr: number;
  accessCode?: string;
  opensAt: string;
  closesAt: string;
  sessions: PaperSessionWindow[];
  rubric: PaperRubricItem[];
  masterPdfFileId?: string;
  masterPdfSiFileId?: string;
  mcqQuestions?: DemoMcqQuestion[];
  createdBy: string;
  releasedAt?: string;
  updatedAt: string;
}

export interface DemoMcqQuestion {
  id: string;
  number: number;
  subjectId: string;
  prompt: string;
  promptSi?: string;
  options: [string, string, string, string, string];
  correctIndex?: number;
  explanation?: string;
}

export interface SubmissionRecord {
  id: string;
  paperId: string;
  paperTitle?: string;
  subjectId?: string;
  ownerId: string;
  studentId: string;
  blindCode: string;
  districtId: string;
  centerId: string;
  batchYear: string;
  mcqAnswers: Record<string, number>;
  partTwoPdfFileId?: string;
  scriptBarcode?: string;
  status: 'SUBMITTED' | 'MARKING' | 'MARKED' | 'QA_VERIFIED' | 'RELEASED';
  claimStatus: 'UNASSIGNED' | 'CLAIMED' | 'COMPLETED';
  claimedBy?: string;
  claimedByEmail?: string;
  leaseExpiresAt?: string;
  rubricScores?: Record<string, number>;
  markerFeedback?: string;
  mcqScore?: number;
  partTwoScore?: number;
  totalScore?: number;
  percentage?: number;
  grade?: 'A' | 'B' | 'C' | 'S' | 'F';
  zScore?: number;
  islandRank?: number;
  districtRank?: number;
  centerRank?: number;
  classRank?: number;
  rewardEarned?: number;
  released: boolean;
  submittedAt: string;
  markedAt?: string;
  releasedAt?: string;
}

export interface MarkerPayoutEntry {
  id: string;
  paperId: string;
  paperTitle: string;
  submissionId: string;
  blindCode: string;
  markerUid: string;
  markerEmail: string;
  rateLkr: number;
  status: 'PENDING_QA' | 'APPROVED' | 'PAID';
  markedAt: string;
  settledAt?: string;
  settledBy?: string;
}

export interface EnrollmentRecord {
  id: string;
  ownerId: string;
  courseId: string;
  monthKey: string;
  status: 'PAID' | 'PENDING' | 'FREE' | 'EXPIRED';
  source: 'BANK_SLIP' | 'ONLINE_GATEWAY' | 'MANUAL_GRANT' | 'FREE_COURSE' | 'QR_UNLOCK';
  recordingUnlockUntil?: string;
  updatedAt: string;
}

export interface PaymentSlipRecord {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  monthKey: string;
  amountLkr: number;
  bankName: string;
  branch?: string;
  reference: string;
  slipFileId?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote?: string;
  reviewedBy?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceLkr: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  ownerId?: string;
  kind: 'STUDENT_FEE' | 'BUNDLE' | 'MARKER_PAYOUT' | 'EVENT_PASS';
  recipientName: string;
  recipientEmail: string;
  recipientRef?: string;
  bankDetails?: string;
  notes?: string;
  accentColor?: string;
  lineItems: InvoiceLineItem[];
  subtotalLkr: number;
  discountLkr: number;
  totalLkr: number;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'VOID';
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'number'
  | 'email'
  | 'sl_phone'
  | 'sl_nic'
  | 'radio'
  | 'checkbox'
  | 'select'
  | 'rating'
  | 'date'
  | 'time'
  | 'file_upload'
  | 'signature_pad'
  | 'center_slot_picker'
  | 'calculated_score';

export interface FormCondition {
  fieldId: string;
  operator: 'equals' | 'not_equals' | 'contains';
  value: string;
}

export interface FormFieldDef {
  id: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  helpText?: string;
  required: boolean;
  width?: 'full' | 'half';
  options?: string[];
  maxRating?: number;
  acceptedMime?: string[];
  maxSizeMb?: number;
  seatCap?: number;
  formula?: string;
  condition?: FormCondition;
}

export interface FormPageDef {
  id: string;
  title: string;
  description?: string;
  fields: FormFieldDef[];
}

export type FormTemplateType =
  | 'CUSTOM'
  | 'ADMISSIONS_NIC'
  | 'BANK_SLIP_PAYMENT'
  | 'SCRIPT_APPEAL'
  | 'CENTER_BOOKING'
  | 'SURVEY_FEEDBACK';

export interface FormDefinition {
  id: string;
  slug: string;
  title: string;
  description: string;
  templateType: FormTemplateType;
  pages: FormPageDef[];
  isPublic: boolean;
  requiresAuth: boolean;
  webhookUrl?: string;
  active: boolean;
  responseCount?: number;
  createdBy: string;
  updatedAt: string;
}

export interface FormResponseRecord {
  id: string;
  formId: string;
  formTitle?: string;
  ownerId?: string;
  respondentEmail?: string;
  answers: Record<string, string | number | boolean | string[]>;
  status: 'NEW' | 'REVIEWED' | 'APPROVED' | 'REJECTED';
  submittedAt: string;
}

export interface AttendanceScanRecord {
  id: string;
  studentUid?: string;
  studentId: string;
  centerId: string;
  paperId?: string;
  scriptBarcode?: string;
  scannedBy: string;
  result: 'VERIFIED_PAID' | 'PROVISIONAL' | 'UNPAID' | 'SUSPENDED' | 'INVALID_SIG';
  scannedAt: string;
}

export interface TuteDispatchRecord {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  title: string;
  monthKey: string;
  method: 'COURIER' | 'SPEED_POST' | 'CENTER_PICKUP';
  trackingCode: string;
  destination: string;
  status: 'PACKED' | 'IN_TRANSIT' | 'OUT_FOR_DELIVERY' | 'CONFIRMED';
  updatedAt: string;
}

export interface CalendarEventRecord {
  id: string;
  title: string;
  description?: string;
  category: 'CLASS' | 'PAPER' | 'SEMINAR' | 'DEADLINE' | 'OPS';
  startsAt: string;
  endsAt: string;
  batchYear?: string;
  subjectId?: string;
  centerId?: string;
  scope: 'all' | 'shared' | 'public' | 'archived';
  isPublic: boolean;
  meetUrl?: string;
  capacity?: number;
  registeredCount?: number;
}

export interface BoardCardRecord {
  id: string;
  title: string;
  description?: string;
  column: 'TO_DO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  category: 'PAPER' | 'MARKING' | 'NIC' | 'TUTE' | 'OPS';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  assigneeName?: string;
  assigneeUid?: string;
  dueDate?: string;
  tags: string[];
  order: number;
  updatedAt: string;
}

export interface MessageRecord {
  id: string;
  threadId: string;
  channel: 'EMAIL' | 'CHAT' | 'ANNOUNCEMENT' | 'TELEGRAM';
  senderUid: string;
  senderName: string;
  senderEmail?: string;
  recipientUid?: string;
  recipientEmail?: string;
  targetAudience?: string;
  subject?: string;
  body: string;
  status: 'SENT' | 'DRAFT' | 'SCHEDULED' | 'READ';
  starred?: boolean;
  createdAt: string;
}

export interface RegradeTicketRecord {
  id: string;
  ownerId: string;
  studentId: string;
  paperId: string;
  paperTitle: string;
  submissionId: string;
  questionRef: string;
  reason: string;
  status: 'OPEN' | 'IN_REVIEW' | 'UPDATED' | 'DISMISSED';
  resolutionNote?: string;
  resolvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  costPoints: number;
  stock: number;
  category: 'STUDY' | 'VOUCHER' | 'MERCH';
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetPath: string;
  summary: string;
  createdAt: string;
}

export interface SignedIdPayload {
  sid: string;
  uid: string;
  batch: string;
  center: string;
  ver: number;
}
