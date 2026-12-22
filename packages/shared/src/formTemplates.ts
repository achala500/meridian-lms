import type { FormDefinition } from './types.js';

const NOW = new Date().toISOString();

export const BUILT_IN_FORM_TEMPLATES: FormDefinition[] = [
  {
    id: 'tpl-admissions-nic',
    slug: 'student-verification',
    title: 'Student Admissions & NIC Verification',
    description: 'Send your NIC photos, school, and center so we can unlock exam halls and issue your verified pass.',
    templateType: 'ADMISSIONS_NIC',
    isPublic: false,
    requiresAuth: true,
    active: true,
    createdBy: 'system',
    updatedAt: NOW,
    pages: [
      {
        id: 'p1',
        title: 'Identity & Contact',
        description: 'Use the exact details that match your Sri Lankan NIC.',
        fields: [
          { id: 'f_full_name', type: 'short_text', label: 'Full Name (with initials)', required: true, width: 'full' },
          { id: 'f_nic', type: 'sl_nic', label: 'NIC Number', placeholder: '200712345678 or 981234567V', required: true, width: 'half' },
          { id: 'f_phone', type: 'sl_phone', label: 'Mobile Number', placeholder: '0771234567', required: true, width: 'half' },
          { id: 'f_school', type: 'short_text', label: 'School', required: true, width: 'full' },
        ],
      },
      {
        id: 'p2',
        title: 'Verification Documents',
        description: 'Upload clear photos. Our team checks these within 24 hours.',
        fields: [
          { id: 'f_photo', type: 'file_upload', label: 'Portrait Photo (white background)', required: true, acceptedMime: ['image/png', 'image/jpeg', 'image/webp'], maxSizeMb: 5 },
          { id: 'f_nic_front', type: 'file_upload', label: 'NIC Front Side', required: true, acceptedMime: ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'], maxSizeMb: 8 },
          { id: 'f_nic_back', type: 'file_upload', label: 'NIC Back Side', required: true, acceptedMime: ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'], maxSizeMb: 8 },
          { id: 'f_sig', type: 'signature_pad', label: 'Student Declaration Signature', required: true },
        ],
      },
    ],
  },
  {
    id: 'tpl-bank-slip',
    slug: 'bank-slip-upload',
    title: 'Bank-Slip Payment Upload',
    description: 'Paid at a bank or CDM? Drop your slip here with your Student ID as the reference.',
    templateType: 'BANK_SLIP_PAYMENT',
    isPublic: false,
    requiresAuth: true,
    active: true,
    createdBy: 'system',
    updatedAt: NOW,
    pages: [
      {
        id: 'p1',
        title: 'Deposit Details',
        fields: [
          { id: 'f_student_id', type: 'short_text', label: 'Student ID (Reference)', placeholder: 'MRD-27-PHY-0108', required: true, width: 'half' },
          { id: 'f_bank', type: 'select', label: 'Bank', required: true, width: 'half', options: ['Bank of Ceylon', "People's Bank", 'Commercial Bank', 'HNB', 'Sampath Bank', 'NSB'] },
          { id: 'f_amount', type: 'number', label: 'Amount Paid (LKR)', required: true, width: 'half' },
          { id: 'f_paid_date', type: 'date', label: 'Deposit Date', required: true, width: 'half' },
          { id: 'f_slip_file', type: 'file_upload', label: 'Bank Slip Photo or PDF', required: true, acceptedMime: ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'], maxSizeMb: 10 },
          { id: 'f_note', type: 'long_text', label: 'Class / Month Note', placeholder: '2027 Physics Paper Class — December', required: false },
        ],
      },
    ],
  },
  {
    id: 'tpl-script-appeal',
    slug: 'mark-correction-appeal',
    title: 'Mark-Correction & Regrade Appeal',
    description: 'Spot something off on your marked paper? Tell us which question needs a second look.',
    templateType: 'SCRIPT_APPEAL',
    isPublic: false,
    requiresAuth: true,
    active: true,
    createdBy: 'system',
    updatedAt: NOW,
    pages: [
      {
        id: 'p1',
        title: 'Paper & Question Details',
        fields: [
          { id: 'f_paper_name', type: 'short_text', label: 'Paper Name / Number', required: true, width: 'half' },
          { id: 'f_part', type: 'radio', label: 'Section', required: true, width: 'half', options: ['Part I (MCQ)', 'Part II (Structured)', 'Part II (Essay)', 'Total Calculation'] },
          { id: 'f_question_no', type: 'short_text', label: 'Question Number(s)', placeholder: 'e.g. Q5 (b)', required: true },
          { id: 'f_reason', type: 'long_text', label: 'Why should this be re-checked?', required: true },
          { id: 'f_evidence', type: 'file_upload', label: 'Supporting Page Photo (optional)', required: false, acceptedMime: ['image/png', 'image/jpeg', 'application/pdf'], maxSizeMb: 10 },
        ],
      },
    ],
  },
  {
    id: 'tpl-center-booking',
    slug: 'center-seat-booking',
    title: 'Exam Center & Seminar Seat Booking',
    description: 'Grab a seat at your nearest hall for this week’s physical paper or revision seminar.',
    templateType: 'CENTER_BOOKING',
    isPublic: true,
    requiresAuth: true,
    active: true,
    createdBy: 'system',
    updatedAt: NOW,
    pages: [
      {
        id: 'p1',
        title: 'Pick Your Hall & Slot',
        fields: [
          { id: 'f_mode', type: 'radio', label: 'How are you sitting this paper?', required: true, options: ['Physical Exam Center', 'Online Live Window'] },
          { id: 'f_center_slot', type: 'center_slot_picker', label: 'Choose Center & Time Slot', required: true, seatCap: 150, condition: { fieldId: 'f_mode', operator: 'equals', value: 'Physical Exam Center' } },
          { id: 'f_need_tute', type: 'radio', label: 'Printed paper medium', required: true, options: ['Sinhala Medium', 'English Medium', 'Tamil Medium'] },
        ],
      },
    ],
  },
  {
    id: 'tpl-survey-feedback',
    slug: 'student-feedback-tute-issue',
    title: 'Student Feedback & Tute Delivery Report',
    description: 'Quick note about a class, teacher, or a missing/delayed tute pack.',
    templateType: 'SURVEY_FEEDBACK',
    isPublic: true,
    requiresAuth: false,
    active: true,
    createdBy: 'system',
    updatedAt: NOW,
    pages: [
      {
        id: 'p1',
        title: 'Tell us what is up',
        fields: [
          { id: 'f_topic', type: 'select', label: 'Topic', required: true, options: ['Class Feedback', 'Tute Delivery Issue', 'Payment Help', 'App Bug', 'Scholarship Request'] },
          { id: 'f_rating', type: 'rating', label: 'Overall Rating', required: false, maxRating: 5 },
          { id: 'f_tracking', type: 'short_text', label: 'Speed Post / Courier Code', required: false, condition: { fieldId: 'f_topic', operator: 'equals', value: 'Tute Delivery Issue' } },
          { id: 'f_message', type: 'long_text', label: 'Details', placeholder: 'Keep it short and clear so we can sort it fast.', required: true },
        ],
      },
    ],
  },
];
