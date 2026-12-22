import type {
  CurriculumId,
  DemoMcqQuestion,
  DistrictDef,
  ExamCenter,
  ProvinceDef,
  RewardItem,
  SubjectDef,
} from './types.js';

export const PROVINCES: ProvinceDef[] = [
  { id: 'WP', name: 'Western', nameSi: 'බස්නාහිර' },
  { id: 'CP', name: 'Central', nameSi: 'මධ්‍යම' },
  { id: 'SP', name: 'Southern', nameSi: 'දකුණු' },
  { id: 'NWP', name: 'North Western', nameSi: 'වයඹ' },
  { id: 'SGP', name: 'Sabaragamuwa', nameSi: 'සබරගමුව' },
  { id: 'NCP', name: 'North Central', nameSi: 'උතුරු මැද' },
  { id: 'UP', name: 'Uva', nameSi: 'ඌව' },
  { id: 'EP', name: 'Eastern', nameSi: 'නැගෙනහිර' },
  { id: 'NP', name: 'Northern', nameSi: 'උතුරු' },
];

/**
 * All 25 Sri Lankan districts with lat/lng and crisp SVG coordinates on a 320x480 Sri Lanka frame.
 */
export const DISTRICTS: DistrictDef[] = [
  { id: 'jaffna', name: 'Jaffna', nameSi: 'යාපනය', provinceId: 'NP', lat: 9.6615, lng: 80.0255, svgX: 112, svgY: 42 },
  { id: 'kilinochchi', name: 'Kilinochchi', nameSi: 'කිලිනොච්චිය', provinceId: 'NP', lat: 9.3803, lng: 80.377, svgX: 128, svgY: 78 },
  { id: 'mannar', name: 'Mannar', nameSi: 'මන්නාරම', provinceId: 'NP', lat: 8.981, lng: 79.9044, svgX: 92, svgY: 116 },
  { id: 'vavuniya', name: 'Vavuniya', nameSi: 'වවුනියාව', provinceId: 'NP', lat: 8.7542, lng: 80.4982, svgX: 145, svgY: 128 },
  { id: 'mullaitivu', name: 'Mullaitivu', nameSi: 'මුලතිව්', provinceId: 'NP', lat: 9.2671, lng: 80.8142, svgX: 162, svgY: 96 },
  { id: 'trincomalee', name: 'Trincomalee', nameSi: 'ත්‍රිකුණාමලය', provinceId: 'EP', lat: 8.5874, lng: 81.2152, svgX: 196, svgY: 142 },
  { id: 'anuradhapura', name: 'Anuradhapura', nameSi: 'අනුරාධපුරය', provinceId: 'NCP', lat: 8.3114, lng: 80.4037, svgX: 138, svgY: 174 },
  { id: 'polonnaruwa', name: 'Polonnaruwa', nameSi: 'පොළොන්නරුව', provinceId: 'NCP', lat: 7.9403, lng: 81.0188, svgX: 190, svgY: 206 },
  { id: 'puttalam', name: 'Puttalam', nameSi: 'පුත්තලම', provinceId: 'NWP', lat: 8.0362, lng: 79.8283, svgX: 84, svgY: 204 },
  { id: 'batticaloa', name: 'Batticaloa', nameSi: 'මඩකලපුව', provinceId: 'EP', lat: 7.731, lng: 81.6747, svgX: 244, svgY: 230 },
  { id: 'kurunegala', name: 'Kurunegala', nameSi: 'කුරුණෑගල', provinceId: 'NWP', lat: 7.4863, lng: 80.3647, svgX: 124, svgY: 256 },
  { id: 'matale', name: 'Matale', nameSi: 'මාතලේ', provinceId: 'CP', lat: 7.4675, lng: 80.6234, svgX: 158, svgY: 260 },
  { id: 'ampara', name: 'Ampara', nameSi: 'අම්පාර', provinceId: 'EP', lat: 7.2975, lng: 81.682, svgX: 246, svgY: 288 },
  { id: 'kandy', name: 'Kandy', nameSi: 'මහනුවර', provinceId: 'CP', lat: 7.2906, lng: 80.6337, svgX: 156, svgY: 294 },
  { id: 'gampaha', name: 'Gampaha', nameSi: 'ගම්පහ', provinceId: 'WP', lat: 7.084, lng: 80.0098, svgX: 90, svgY: 312 },
  { id: 'kegalle', name: 'Kegalle', nameSi: 'කෑගල්ල', provinceId: 'SGP', lat: 7.2513, lng: 80.3464, svgX: 128, svgY: 304 },
  { id: 'badulla', name: 'Badulla', nameSi: 'බදුල්ල', provinceId: 'UP', lat: 6.9934, lng: 81.055, svgX: 202, svgY: 326 },
  { id: 'colombo', name: 'Colombo', nameSi: 'කොළඹ', provinceId: 'WP', lat: 6.9271, lng: 79.8612, svgX: 84, svgY: 338 },
  { id: 'nuwaraeliya', name: 'Nuwara Eliya', nameSi: 'නුවරඑළිය', provinceId: 'CP', lat: 6.9497, lng: 80.7891, svgX: 170, svgY: 334 },
  { id: 'monaragala', name: 'Monaragala', nameSi: 'මොණරාගල', provinceId: 'UP', lat: 6.8728, lng: 81.3507, svgX: 228, svgY: 356 },
  { id: 'kalutara', name: 'Kalutara', nameSi: 'කළුතර', provinceId: 'WP', lat: 6.5854, lng: 79.9607, svgX: 96, svgY: 374 },
  { id: 'ratnapura', name: 'Ratnapura', nameSi: 'රත්නපුර', provinceId: 'SGP', lat: 6.6828, lng: 80.3992, svgX: 144, svgY: 374 },
  { id: 'hambantota', name: 'Hambantota', nameSi: 'හම්බන්තොට', provinceId: 'SP', lat: 6.1429, lng: 81.1212, svgX: 212, svgY: 416 },
  { id: 'galle', name: 'Galle', nameSi: 'ගාල්ල', provinceId: 'SP', lat: 6.0535, lng: 80.221, svgX: 118, svgY: 422 },
  { id: 'matara', name: 'Matara', nameSi: 'මාතර', provinceId: 'SP', lat: 5.9549, lng: 80.555, svgX: 158, svgY: 438 },
];

export const INTERNATIONAL_HUBS = [
  { id: 'sl-colombo', label: 'Colombo HQ', country: 'Sri Lanka', lat: 6.9271, lng: 79.8612, students: 1842, activePapers: 4 },
  { id: 'sl-kandy', label: 'Kandy Hub', country: 'Sri Lanka', lat: 7.2906, lng: 80.6337, students: 914, activePapers: 4 },
  { id: 'ae-dubai', label: 'Dubai Cohort', country: 'UAE', lat: 25.2048, lng: 55.2708, students: 164, activePapers: 2 },
  { id: 'sg-singapore', label: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198, students: 82, activePapers: 1 },
  { id: 'uk-london', label: 'London', country: 'United Kingdom', lat: 51.5072, lng: -0.1276, students: 129, activePapers: 2 },
  { id: 'au-melbourne', label: 'Melbourne', country: 'Australia', lat: -37.8136, lng: 144.9631, students: 112, activePapers: 1 },
  { id: 'jp-tokyo', label: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, students: 46, activePapers: 1 },
];

export const CURRICULA: { id: CurriculumId; label: string; short: string; labelSi: string }[] = [
  { id: 'SL_AL', label: 'G.C.E. Advanced Level', short: 'A/L', labelSi: 'උසස් පෙළ' },
  { id: 'SL_OL', label: 'G.C.E. Ordinary Level', short: 'O/L', labelSi: 'සාමාන්‍ය පෙළ' },
  { id: 'EDEXCEL', label: 'Pearson Edexcel (IAL / IGCSE)', short: 'Edexcel', labelSi: 'Edexcel' },
  { id: 'CAMBRIDGE', label: 'Cambridge AS / A-Level', short: 'Cambridge', labelSi: 'Cambridge' },
];

export const SUBJECTS: SubjectDef[] = [
  { id: 'physics', code: 'PHY', name: 'Physics', nameSi: 'භෞතික විද්‍යාව', curriculum: 'SL_AL', streams: ['PHYSICAL_SCIENCE', 'BIOLOGICAL_SCIENCE'], color: '#2563EB', nationalMean: 54.2, nationalStdDev: 16.4 },
  { id: 'chemistry', code: 'CHM', name: 'Chemistry', nameSi: 'රසායන විද්‍යාව', curriculum: 'SL_AL', streams: ['PHYSICAL_SCIENCE', 'BIOLOGICAL_SCIENCE'], color: '#059669', nationalMean: 51.8, nationalStdDev: 17.1 },
  { id: 'combined-maths', code: 'CMT', name: 'Combined Mathematics', nameSi: 'සංයුක්ත ගණිතය', curriculum: 'SL_AL', streams: ['PHYSICAL_SCIENCE'], color: '#4F46E5', nationalMean: 48.6, nationalStdDev: 19.2 },
  { id: 'biology', code: 'BIO', name: 'Biology', nameSi: 'ජීව විද්‍යාව', curriculum: 'SL_AL', streams: ['BIOLOGICAL_SCIENCE'], color: '#16A34A', nationalMean: 53.5, nationalStdDev: 15.8 },
  { id: 'ict', code: 'ICT', name: 'ICT', nameSi: 'තොරතුරු තාක්ෂණය', curriculum: 'SL_AL', streams: ['PHYSICAL_SCIENCE', 'TECHNOLOGY', 'COMMERCE', 'ARTS'], color: '#0EA5E9', nationalMean: 56.0, nationalStdDev: 15.2 },
  { id: 'accounting', code: 'ACC', name: 'Accounting', nameSi: 'ගිණුම්කරණය', curriculum: 'SL_AL', streams: ['COMMERCE'], color: '#D97706', nationalMean: 55.3, nationalStdDev: 16.8 },
  { id: 'economics', code: 'ECO', name: 'Economics', nameSi: 'ආර්ථික විද්‍යාව', curriculum: 'SL_AL', streams: ['COMMERCE', 'ARTS'], color: '#B45309', nationalMean: 52.1, nationalStdDev: 14.9 },
  { id: 'business', code: 'BST', name: 'Business Studies', nameSi: 'ව්‍යාපාර අධ්‍යයනය', curriculum: 'SL_AL', streams: ['COMMERCE'], color: '#7C3AED', nationalMean: 57.4, nationalStdDev: 14.1 },
  { id: 'sinhala', code: 'SIN', name: 'Sinhala', nameSi: 'සිංහල', curriculum: 'SL_AL', streams: ['ARTS'], color: '#DC2626', nationalMean: 59.2, nationalStdDev: 13.7 },
  { id: 'political-science', code: 'POL', name: 'Political Science', nameSi: 'දේශපාලන විද්‍යාව', curriculum: 'SL_AL', streams: ['ARTS'], color: '#64748B', nationalMean: 54.0, nationalStdDev: 15.0 },
  { id: 'ol-maths', code: 'OLM', name: 'Mathematics (O/L)', nameSi: 'ගණිතය (සා.පෙළ)', curriculum: 'SL_OL', streams: ['OL_GENERAL'], color: '#2563EB', nationalMean: 55.0, nationalStdDev: 18.0 },
  { id: 'ol-science', code: 'OLS', name: 'Science (O/L)', nameSi: 'විද්‍යාව (සා.පෙළ)', curriculum: 'SL_OL', streams: ['OL_GENERAL'], color: '#059669', nationalMean: 57.0, nationalStdDev: 16.0 },
  { id: 'edexcel-physics', code: 'EPY', name: 'Edexcel IAL Physics', nameSi: 'Edexcel Physics', curriculum: 'EDEXCEL', streams: ['INTERNATIONAL'], color: '#2563EB', nationalMean: 62.0, nationalStdDev: 14.0 },
  { id: 'cambridge-maths', code: 'CMM', name: 'Cambridge A-Level Maths', nameSi: 'Cambridge Maths', curriculum: 'CAMBRIDGE', streams: ['INTERNATIONAL'], color: '#4F46E5', nationalMean: 64.0, nationalStdDev: 13.5 },
];

export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export const EXAM_CENTERS: ExamCenter[] = [
  { id: 'c001', name: 'Meridian Hall — Nugegoda', city: 'Nugegoda', districtId: 'colombo', provinceId: 'WP', address: 'High Level Rd, Nugegoda', phone: '011 282 4100', telegramHandle: '@MeridianNugegoda', mapsUrl: 'https://maps.google.com/?q=Nugegoda+Sri+Lanka', openDays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], slots: ['07:30 - 12:30', '13:00 - 18:00'], capacity: 450, active: true },
  { id: 'c002', name: 'Summit Hall — Kurunegala', city: 'Kurunegala', districtId: 'kurunegala', provinceId: 'NWP', address: 'Colombo Rd, Kurunegala', phone: '037 222 1400', telegramHandle: '@MeridianKurunegala', mapsUrl: 'https://maps.google.com/?q=Kurunegala+Sri+Lanka', openDays: ['Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], slots: ['07:30 - 12:30', '13:00 - 18:00'], capacity: 380, active: true },
  { id: 'c003', name: 'Hillside Center — Kandy', city: 'Kandy', districtId: 'kandy', provinceId: 'CP', address: 'Peradeniya Rd, Kandy', phone: '081 223 4820', telegramHandle: '@MeridianKandy', mapsUrl: 'https://maps.google.com/?q=Kandy+Sri+Lanka', openDays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], slots: ['07:30 - 12:30', '13:00 - 18:00'], capacity: 340, active: true },
  { id: 'c004', name: 'Sabaragamuwa Hub — Kegalle', city: 'Kegalle', districtId: 'kegalle', provinceId: 'SGP', address: 'Main St, Kegalle', phone: '035 222 3910', telegramHandle: '@MeridianKegalle', mapsUrl: 'https://maps.google.com/?q=Kegalle+Sri+Lanka', openDays: ['Mo', 'We', 'Th', 'Sa', 'Su'], slots: ['08:00 - 13:00', '13:30 - 18:30'], capacity: 260, active: true },
  { id: 'c005', name: 'Metro Campus — Gampaha', city: 'Gampaha', districtId: 'gampaha', provinceId: 'WP', address: 'Yakkala Rd, Gampaha', phone: '033 222 8840', telegramHandle: '@MeridianGampaha', mapsUrl: 'https://maps.google.com/?q=Gampaha+Sri+Lanka', openDays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], slots: ['07:30 - 12:30', '13:00 - 18:00'], capacity: 400, active: true },
  { id: 'c006', name: 'Fort Academy — Galle', city: 'Galle', districtId: 'galle', provinceId: 'SP', address: 'Wakwella Rd, Galle', phone: '091 224 1900', telegramHandle: '@MeridianGalle', mapsUrl: 'https://maps.google.com/?q=Galle+Sri+Lanka', openDays: ['Mo', 'Tu', 'Th', 'Fr', 'Sa', 'Su'], slots: ['07:30 - 12:30', '13:00 - 18:00'], capacity: 310, active: true },
  { id: 'c007', name: 'Southern Wing — Matara', city: 'Matara', districtId: 'matara', provinceId: 'SP', address: 'Anagarika Dharmapala Mw, Matara', phone: '041 222 6700', telegramHandle: '@MeridianMatara', mapsUrl: 'https://maps.google.com/?q=Matara+Sri+Lanka', openDays: ['Tu', 'We', 'Fr', 'Sa', 'Su'], slots: ['08:00 - 13:00', '13:30 - 18:30'], capacity: 280, active: true },
  { id: 'c008', name: 'Kelani Hall — Kiribathgoda', city: 'Kiribathgoda', districtId: 'gampaha', provinceId: 'WP', address: 'Kandy Rd, Kiribathgoda', phone: '011 291 3400', telegramHandle: '@MeridianKiribathgoda', mapsUrl: 'https://maps.google.com/?q=Kiribathgoda+Sri+Lanka', openDays: ['Mo', 'We', 'Fr', 'Sa'], slots: ['08:00 - 13:00', '13:30 - 18:30'], capacity: 240, active: true },
  { id: 'c009', name: 'North Center — Jaffna', city: 'Jaffna', districtId: 'jaffna', provinceId: 'NP', address: 'Hospital Rd, Jaffna', phone: '021 222 4510', telegramHandle: '@MeridianJaffna', mapsUrl: 'https://maps.google.com/?q=Jaffna+Sri+Lanka', openDays: ['Tu', 'Th', 'Sa', 'Su'], slots: ['08:00 - 13:00', '13:30 - 18:30'], capacity: 220, active: true },
  { id: 'c010', name: 'Coastal Hub — Kalutara', city: 'Kalutara', districtId: 'kalutara', provinceId: 'WP', address: 'Galle Rd, Kalutara South', phone: '034 222 7100', telegramHandle: '@MeridianKalutara', mapsUrl: 'https://maps.google.com/?q=Kalutara+Sri+Lanka', openDays: ['Mo', 'We', 'Th', 'Sa'], slots: ['08:00 - 13:00', '13:30 - 18:30'], capacity: 210, active: true },
  { id: 'c011', name: 'Lagoon Center — Negombo', city: 'Negombo', districtId: 'gampaha', provinceId: 'WP', address: 'Maristella Rd, Negombo', phone: '031 223 1180', telegramHandle: '@MeridianNegombo', mapsUrl: 'https://maps.google.com/?q=Negombo+Sri+Lanka', openDays: ['Tu', 'Th', 'Fr', 'Sa'], slots: ['08:00 - 13:00', '13:30 - 18:30'], capacity: 200, active: true },
  { id: 'c012', name: 'Unity Hall — Horana', city: 'Horana', districtId: 'kalutara', provinceId: 'WP', address: 'Ratnapura Rd, Horana', phone: '034 226 1240', telegramHandle: '@MeridianHorana', mapsUrl: 'https://maps.google.com/?q=Horana+Sri+Lanka', openDays: ['Tu', 'Fr', 'Sa', 'Su'], slots: ['08:00 - 13:00'], capacity: 180, active: true },
  { id: 'c013', name: 'Rajarata Hub — Anuradhapura', city: 'Anuradhapura', districtId: 'anuradhapura', provinceId: 'NCP', address: 'Maithripala Senanayake Mw, Anuradhapura', phone: '025 222 5090', telegramHandle: '@MeridianAnuradhapura', mapsUrl: 'https://maps.google.com/?q=Anuradhapura+Sri+Lanka', openDays: ['Mo', 'Tu', 'Th', 'Sa', 'Su'], slots: ['07:30 - 12:30', '13:00 - 18:00'], capacity: 260, active: true },
  { id: 'c014', name: 'Gem City Hall — Ratnapura', city: 'Ratnapura', districtId: 'ratnapura', provinceId: 'SGP', address: 'Colombo Rd, Ratnapura', phone: '045 222 4400', telegramHandle: '@MeridianRatnapura', mapsUrl: 'https://maps.google.com/?q=Ratnapura+Sri+Lanka', openDays: ['Mo', 'We', 'Fr', 'Sa', 'Su'], slots: ['08:00 - 13:00', '13:30 - 18:30'], capacity: 240, active: true },
  { id: 'c015', name: 'Uva Heights — Badulla', city: 'Badulla', districtId: 'badulla', provinceId: 'UP', address: 'Lower St, Badulla', phone: '055 222 6120', telegramHandle: '@MeridianBadulla', mapsUrl: 'https://maps.google.com/?q=Badulla+Sri+Lanka', openDays: ['Tu', 'Th', 'Fr', 'Sa'], slots: ['08:00 - 13:00', '13:30 - 18:30'], capacity: 200, active: true },
  { id: 'c016', name: 'Heritage Hall — Matale', city: 'Matale', districtId: 'matale', provinceId: 'CP', address: 'Trincomalee St, Matale', phone: '066 222 3310', telegramHandle: '@MeridianMatale', mapsUrl: 'https://maps.google.com/?q=Matale+Sri+Lanka', openDays: ['Mo', 'We', 'Sa'], slots: ['08:00 - 13:00'], capacity: 160, active: true },
  { id: 'c017', name: 'Eastern Wing — Batticaloa', city: 'Batticaloa', districtId: 'batticaloa', provinceId: 'EP', address: 'Bar Rd, Batticaloa', phone: '065 222 7290', telegramHandle: '@MeridianBatticaloa', mapsUrl: 'https://maps.google.com/?q=Batticaloa+Sri+Lanka', openDays: ['Tu', 'Th', 'Sa'], slots: ['08:00 - 13:00'], capacity: 170, active: true },
  { id: 'c018', name: 'Harbor Center — Trincomalee', city: 'Trincomalee', districtId: 'trincomalee', provinceId: 'EP', address: 'Central Rd, Trincomalee', phone: '026 222 1980', telegramHandle: '@MeridianTrinco', mapsUrl: 'https://maps.google.com/?q=Trincomalee+Sri+Lanka', openDays: ['We', 'Sa', 'Su'], slots: ['08:00 - 13:00'], capacity: 150, active: true },
  { id: 'c019', name: 'East Plains — Ampara', city: 'Ampara', districtId: 'ampara', provinceId: 'EP', address: 'D.S. Senanayake St, Ampara', phone: '063 222 4190', telegramHandle: '@MeridianAmpara', mapsUrl: 'https://maps.google.com/?q=Ampara+Sri+Lanka', openDays: ['Mo', 'Th', 'Sa'], slots: ['08:00 - 13:00'], capacity: 150, active: true },
  { id: 'c020', name: 'Wayamba West — Chilaw', city: 'Chilaw', districtId: 'puttalam', provinceId: 'NWP', address: 'Kurunegala Rd, Chilaw', phone: '032 222 3020', telegramHandle: '@MeridianChilaw', mapsUrl: 'https://maps.google.com/?q=Chilaw+Sri+Lanka', openDays: ['Tu', 'Fr', 'Sa'], slots: ['08:00 - 13:00'], capacity: 150, active: true },
  { id: 'c021', name: 'Kings Hall — Polonnaruwa', city: 'Polonnaruwa', districtId: 'polonnaruwa', provinceId: 'NCP', address: 'Kaduruwela, Polonnaruwa', phone: '027 222 5440', telegramHandle: '@MeridianPolonnaruwa', mapsUrl: 'https://maps.google.com/?q=Polonnaruwa+Sri+Lanka', openDays: ['Mo', 'We', 'Sa'], slots: ['08:00 - 13:00'], capacity: 160, active: true },
  { id: 'c022', name: 'Highland Center — Nuwara Eliya', city: 'Nuwara Eliya', districtId: 'nuwaraeliya', provinceId: 'CP', address: 'Lawson St, Nuwara Eliya', phone: '052 222 3870', telegramHandle: '@MeridianNuwaraEliya', mapsUrl: 'https://maps.google.com/?q=Nuwara+Eliya+Sri+Lanka', openDays: ['Mo', 'Th', 'Su'], slots: ['08:30 - 13:30'], capacity: 140, active: true },
  { id: 'c023', name: 'Ruhuna Hall — Tangalle', city: 'Tangalle', districtId: 'hambantota', provinceId: 'SP', address: 'Beliatta Rd, Tangalle', phone: '047 224 0900', telegramHandle: '@MeridianTangalle', mapsUrl: 'https://maps.google.com/?q=Tangalle+Sri+Lanka', openDays: ['We', 'Fr', 'Su'], slots: ['08:00 - 13:00'], capacity: 150, active: true },
  { id: 'c024', name: 'Wellassa Hall — Monaragala', city: 'Monaragala', districtId: 'monaragala', provinceId: 'UP', address: 'Wellawaya Rd, Monaragala', phone: '055 227 6110', telegramHandle: '@MeridianMonaragala', mapsUrl: 'https://maps.google.com/?q=Monaragala+Sri+Lanka', openDays: ['Tu', 'Sa', 'Su'], slots: ['08:00 - 13:00'], capacity: 140, active: true },
  { id: 'c025', name: 'Vanni Center — Vavuniya', city: 'Vavuniya', districtId: 'vavuniya', provinceId: 'NP', address: 'Station Rd, Vavuniya', phone: '024 222 5030', telegramHandle: '@MeridianVavuniya', mapsUrl: 'https://maps.google.com/?q=Vavuniya+Sri+Lanka', openDays: ['We', 'Sa'], slots: ['08:30 - 13:30'], capacity: 130, active: true },
  { id: 'c026', name: 'Town Hall — Bandarawela', city: 'Bandarawela', districtId: 'badulla', provinceId: 'UP', address: 'Badulla Rd, Bandarawela', phone: '057 222 2910', telegramHandle: '@MeridianBandarawela', mapsUrl: 'https://maps.google.com/?q=Bandarawela+Sri+Lanka', openDays: ['Mo', 'Fr', 'Su'], slots: ['08:00 - 13:00'], capacity: 160, active: true },
  { id: 'c027', name: 'Gateway — Panadura', city: 'Panadura', districtId: 'kalutara', provinceId: 'WP', address: 'Galle Rd, Panadura', phone: '038 223 7100', telegramHandle: '@MeridianPanadura', mapsUrl: 'https://maps.google.com/?q=Panadura+Sri+Lanka', openDays: ['Mo', 'We', 'Fr', 'Sa'], slots: ['07:30 - 12:30', '13:00 - 18:00'], capacity: 210, active: true },
  { id: 'c028', name: 'Central — Kuliyapitiya', city: 'Kuliyapitiya', districtId: 'kurunegala', provinceId: 'NWP', address: 'Madampe Rd, Kuliyapitiya', phone: '037 228 1900', telegramHandle: '@MeridianKuliyapitiya', mapsUrl: 'https://maps.google.com/?q=Kuliyapitiya+Sri+Lanka', openDays: ['Tu', 'Th', 'Sa'], slots: ['08:00 - 13:00'], capacity: 150, active: true },
  { id: 'c029', name: 'Junction Hall — Avissawella', city: 'Avissawella', districtId: 'colombo', provinceId: 'WP', address: 'High Level Rd, Avissawella', phone: '036 222 2410', telegramHandle: '@MeridianAvissawella', mapsUrl: 'https://maps.google.com/?q=Avissawella+Sri+Lanka', openDays: ['Tu', 'Fr', 'Su'], slots: ['08:00 - 13:00'], capacity: 150, active: true },
  { id: 'c030', name: 'Sathra Hall — Embilipitiya', city: 'Embilipitiya', districtId: 'ratnapura', provinceId: 'SGP', address: 'Nonagama Rd, Embilipitiya', phone: '047 223 0200', telegramHandle: '@MeridianEmbilipitiya', mapsUrl: 'https://maps.google.com/?q=Embilipitiya+Sri+Lanka', openDays: ['Mo', 'Th', 'Sa'], slots: ['08:00 - 13:00'], capacity: 160, active: true },
  { id: 'c031', name: 'Kadawatha Annex', city: 'Kadawatha', districtId: 'gampaha', provinceId: 'WP', address: 'Kandy Rd, Kadawatha', phone: '011 292 6100', telegramHandle: '@MeridianKadawatha', mapsUrl: 'https://maps.google.com/?q=Kadawatha+Sri+Lanka', openDays: ['Mo', 'Tu', 'Th', 'Sa'], slots: ['08:00 - 13:00', '13:30 - 18:30'], capacity: 200, active: true },
  { id: 'c032', name: 'Ambalangoda Coastal', city: 'Ambalangoda', districtId: 'galle', provinceId: 'SP', address: 'Galle Rd, Ambalangoda', phone: '091 225 6010', telegramHandle: '@MeridianAmbalangoda', mapsUrl: 'https://maps.google.com/?q=Ambalangoda+Sri+Lanka', openDays: ['We', 'Fr', 'Su'], slots: ['08:00 - 13:00'], capacity: 140, active: true },
  { id: 'c033', name: 'Gampola Town Hall', city: 'Gampola', districtId: 'kandy', provinceId: 'CP', address: 'Kandy Rd, Gampola', phone: '081 235 1290', telegramHandle: '@MeridianGampola', mapsUrl: 'https://maps.google.com/?q=Gampola+Sri+Lanka', openDays: ['Tu', 'Fr', 'Sa'], slots: ['08:00 - 13:00'], capacity: 140, active: true },
  { id: 'c034', name: 'Dambulla Hub', city: 'Dambulla', districtId: 'matale', provinceId: 'CP', address: 'Kandy Rd, Dambulla', phone: '066 228 4110', telegramHandle: '@MeridianDambulla', mapsUrl: 'https://maps.google.com/?q=Dambulla+Sri+Lanka', openDays: ['Th', 'Sa', 'Su'], slots: ['08:00 - 13:00'], capacity: 150, active: true },
  { id: 'c035', name: 'Puttalam Annex', city: 'Puttalam', districtId: 'puttalam', provinceId: 'NWP', address: 'Kurunegala Rd, Puttalam', phone: '032 226 5100', telegramHandle: '@MeridianPuttalam', mapsUrl: 'https://maps.google.com/?q=Puttalam+Sri+Lanka', openDays: ['We', 'Sa'], slots: ['08:00 - 13:00'], capacity: 120, active: true },
  { id: 'c036', name: 'Maharagama Center', city: 'Maharagama', districtId: 'colombo', provinceId: 'WP', address: 'Dehiwala Rd, Maharagama', phone: '011 285 0900', telegramHandle: '@MeridianMaharagama', mapsUrl: 'https://maps.google.com/?q=Maharagama+Sri+Lanka', openDays: ['Mo', 'Tu', 'We', 'Fr', 'Sa'], slots: ['07:30 - 12:30', '13:00 - 18:00'], capacity: 250, active: true },
  { id: 'c037', name: 'Homagama Study Hub', city: 'Homagama', districtId: 'colombo', provinceId: 'WP', address: 'Pitipana, Homagama', phone: '011 289 5120', telegramHandle: '@MeridianHomagama', mapsUrl: 'https://maps.google.com/?q=Homagama+Sri+Lanka', openDays: ['Tu', 'Th', 'Sa', 'Su'], slots: ['08:00 - 13:00'], capacity: 180, active: true },
  { id: 'c038', name: 'Mathugama Annex', city: 'Mathugama', districtId: 'kalutara', provinceId: 'WP', address: 'Aluthgama Rd, Mathugama', phone: '034 224 7200', telegramHandle: '@MeridianMathugama', mapsUrl: 'https://maps.google.com/?q=Mathugama+Sri+Lanka', openDays: ['We', 'Su'], slots: ['08:00 - 13:00'], capacity: 120, active: true },
  { id: 'c039', name: 'Galgamuwa Hall', city: 'Galgamuwa', districtId: 'kurunegala', provinceId: 'NWP', address: 'Anuradhapura Rd, Galgamuwa', phone: '037 225 3200', telegramHandle: '@MeridianGalgamuwa', mapsUrl: 'https://maps.google.com/?q=Galgamuwa+Sri+Lanka', openDays: ['Th', 'Sa'], slots: ['08:00 - 13:00'], capacity: 120, active: true },
  { id: 'c040', name: 'Balangoda Center', city: 'Balangoda', districtId: 'ratnapura', provinceId: 'SGP', address: 'Barnes Ratwatte Mw, Balangoda', phone: '045 228 7300', telegramHandle: '@MeridianBalangoda', mapsUrl: 'https://maps.google.com/?q=Balangoda+Sri+Lanka', openDays: ['Fr', 'Su'], slots: ['08:00 - 13:00'], capacity: 120, active: true },
  { id: 'c041', name: 'Mawanella Center', city: 'Mawanella', districtId: 'kegalle', provinceId: 'SGP', address: 'Kandy Rd, Mawanella', phone: '035 224 6200', telegramHandle: '@MeridianMawanella', mapsUrl: 'https://maps.google.com/?q=Mawanella+Sri+Lanka', openDays: ['We', 'Sa'], slots: ['08:00 - 13:00'], capacity: 140, active: true },
  { id: 'c042', name: 'Mannar Coastal', city: 'Mannar', districtId: 'mannar', provinceId: 'NP', address: 'Main St, Mannar', phone: '023 222 2410', telegramHandle: '@MeridianMannar', mapsUrl: 'https://maps.google.com/?q=Mannar+Sri+Lanka', openDays: ['Sa', 'Su'], slots: ['08:30 - 13:30'], capacity: 100, active: true },
  { id: 'c043', name: 'Kilinochchi Annex', city: 'Kilinochchi', districtId: 'kilinochchi', provinceId: 'NP', address: 'A9 Rd, Kilinochchi', phone: '021 228 5100', telegramHandle: '@MeridianKilinochchi', mapsUrl: 'https://maps.google.com/?q=Kilinochchi+Sri+Lanka', openDays: ['Sa'], slots: ['08:30 - 13:30'], capacity: 100, active: true },
  { id: 'c044', name: 'Mullaitivu Study Room', city: 'Mullaitivu', districtId: 'mullaitivu', provinceId: 'NP', address: 'Puthukkudiyiruppu Rd, Mullaitivu', phone: '021 229 0100', telegramHandle: '@MeridianMullaitivu', mapsUrl: 'https://maps.google.com/?q=Mullaitivu+Sri+Lanka', openDays: ['Su'], slots: ['08:30 - 13:30'], capacity: 90, active: true },
  { id: 'c045', name: 'Tissamaharama Hall', city: 'Tissamaharama', districtId: 'hambantota', provinceId: 'SP', address: 'Main St, Tissamaharama', phone: '047 223 7100', telegramHandle: '@MeridianTissa', mapsUrl: 'https://maps.google.com/?q=Tissamaharama+Sri+Lanka', openDays: ['Tu', 'Sa'], slots: ['08:00 - 13:00'], capacity: 120, active: true },
  { id: 'c046', name: 'Online Island-Wide', city: 'Online', districtId: 'colombo', provinceId: 'WP', address: 'Live Web Exam Hall & PDF Upload', phone: '011 282 4199', telegramHandle: '@MeridianOnline', mapsUrl: 'https://maps.google.com/?q=Colombo+Sri+Lanka', openDays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], slots: ['Flexible Live Window'], capacity: 25000, active: true },
];

export const DEMO_MCQ_QUESTIONS: DemoMcqQuestion[] = [
  {
    id: 'demo-phy-1',
    number: 1,
    subjectId: 'physics',
    prompt: 'A body starts from rest and moves with a uniform acceleration of 2 m s^-2. How far does it travel during the first 5 seconds?',
    promptSi: 'නිශ්චලතාවයෙන් ආරම්භ කරන වස්තුවක් 2 m s^-2 ඒකාකාර ත්වරණයකින් ගමන් කරයි. පළමු තත්පර 5 තුළ එය ගමන් කරන දුර කොපමණද?',
    options: ['10 m', '15 m', '20 m', '25 m', '50 m'],
    correctIndex: 3,
    explanation: 's = ut + 1/2 a t^2 = 0 + 0.5 * 2 * 25 = 25 m.',
  },
  {
    id: 'demo-phy-2',
    number: 2,
    subjectId: 'physics',
    prompt: 'Two resistors of 6 ohm and 3 ohm are connected in parallel across a 6 V ideal battery. What total current leaves the battery?',
    promptSi: '6 ohm හා 3 ohm ප්‍රතිරෝධක දෙකක් 6 V පරිපූර්ණ බැටරියක් හරහා සමාන්තරගතව සම්බන්ධ කර ඇත. බැටරියෙන් පිටවන මුළු ධාරාව කොපමණද?',
    options: ['1 A', '2 A', '3 A', '4 A', '6 A'],
    correctIndex: 2,
    explanation: 'Equivalent resistance R = (6 * 3) / (6 + 3) = 2 ohm. Current I = V / R = 6 / 2 = 3 A.',
  },
  {
    id: 'demo-maths-3',
    number: 3,
    subjectId: 'combined-maths',
    prompt: 'What is the derivative of f(x) = x^3 - 6x^2 + 9x at x = 2?',
    promptSi: 'x = 2 හිදී f(x) = x^3 - 6x^2 + 9x හි ව්‍යුත්පන්නය කොපමණද?',
    options: ['-3', '-1', '0', '3', '5'],
    correctIndex: 0,
    explanation: "f'(x) = 3x^2 - 12x + 9. At x = 2: 3(4) - 24 + 9 = -3.",
  },
  {
    id: 'demo-bio-4',
    number: 4,
    subjectId: 'biology',
    prompt: 'Which organelle is responsible for packaging and modifying proteins before secretion from a eukaryotic cell?',
    promptSi: 'සූන්‍යෂ්ටික සෛලයකින් ස්‍රාවය කිරීමට පෙර ප්‍රෝටීන වෙනස් කිරීම හා ඇසුරුම් කිරීම සිදු කරන ඉන්ද්‍රියිකාව කුමක්ද?',
    options: ['Ribosome', 'Golgi apparatus', 'Lysosome', 'Peroxisome', 'Centrosome'],
    correctIndex: 1,
    explanation: 'The Golgi apparatus modifies, sorts, and packages proteins into secretory vesicles.',
  },
  {
    id: 'demo-chem-5',
    number: 5,
    subjectId: 'chemistry',
    prompt: 'What is the pH of a 0.001 mol dm^-3 aqueous solution of HCl at 25 C (assuming complete dissociation)?',
    promptSi: '25 C හිදී 0.001 mol dm^-3 HCl ජලීය ද්‍රාවණයක pH අගය කොපමණද (පූර්ණ විඝටනය උපකල්පනය කරන්න)?',
    options: ['1', '2', '3', '4', '11'],
    correctIndex: 2,
    explanation: '[H+] = 10^-3 mol dm^-3, so pH = -log10(10^-3) = 3.',
  },
];

export const REWARD_CATALOG: RewardItem[] = [
  { id: 'rew-book-phy', title: '2027 Physics Formula & Past Paper Pack', description: 'Printed summary workbook delivered to your nearest center.', costPoints: 650, stock: 120, category: 'STUDY' },
  { id: 'rew-voucher-500', title: 'LKR 500 Monthly Fee Credit', description: 'Redeem once toward any monthly paper or theory class.', costPoints: 900, stock: 80, category: 'VOUCHER' },
  { id: 'rew-calc-kit', title: 'Exam Hall Stationery Kit', description: 'Clear pouch, black gel pens, ruler, and geometric set.', costPoints: 450, stock: 200, category: 'MERCH' },
  { id: 'rew-hoodie', title: 'Meridian Scholars Tee', description: 'Clean monochrome heavyweight cotton shirt.', costPoints: 1800, stock: 45, category: 'MERCH' },
];

export const TODAY_DAY_CODE = (() => {
  const map: Record<number, 'Su' | 'Mo' | 'Tu' | 'We' | 'Th' | 'Fr' | 'Sa'> = {
    0: 'Su', 1: 'Mo', 2: 'Tu', 3: 'We', 4: 'Th', 5: 'Fr', 6: 'Sa',
  };
  return map[new Date().getDay()];
})();

export function getDistrictName(districtId?: string): string {
  return DISTRICTS.find((d) => d.id === districtId)?.name || 'Unknown';
}

export function getProvinceName(provinceId?: string): string {
  return PROVINCES.find((p) => p.id === provinceId)?.name || 'Unknown';
}

export function getCenterById(centerId?: string): ExamCenter | undefined {
  return EXAM_CENTERS.find((c) => c.id === centerId);
}

export function getSubjectById(subjectId?: string): SubjectDef | undefined {
  return SUBJECTS.find((s) => s.id === subjectId);
}
