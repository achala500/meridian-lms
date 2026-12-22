// server-src/index.mjs
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import crypto3 from "node:crypto";

// ../../packages/shared/src/catalog.ts
var PROVINCES = [
  { id: "WP", name: "Western", nameSi: "\u0DB6\u0DC3\u0DCA\u0DB1\u0DCF\u0DC4\u0DD2\u0DBB" },
  { id: "CP", name: "Central", nameSi: "\u0DB8\u0DB0\u0DCA\u200D\u0DBA\u0DB8" },
  { id: "SP", name: "Southern", nameSi: "\u0DAF\u0D9A\u0DD4\u0DAB\u0DD4" },
  { id: "NWP", name: "North Western", nameSi: "\u0DC0\u0DBA\u0DB9" },
  { id: "SGP", name: "Sabaragamuwa", nameSi: "\u0DC3\u0DB6\u0DBB\u0D9C\u0DB8\u0DD4\u0DC0" },
  { id: "NCP", name: "North Central", nameSi: "\u0D8B\u0DAD\u0DD4\u0DBB\u0DD4 \u0DB8\u0DD0\u0DAF" },
  { id: "UP", name: "Uva", nameSi: "\u0D8C\u0DC0" },
  { id: "EP", name: "Eastern", nameSi: "\u0DB1\u0DD0\u0D9C\u0DD9\u0DB1\u0DC4\u0DD2\u0DBB" },
  { id: "NP", name: "Northern", nameSi: "\u0D8B\u0DAD\u0DD4\u0DBB\u0DD4" }
];
var DISTRICTS = [
  { id: "jaffna", name: "Jaffna", nameSi: "\u0DBA\u0DCF\u0DB4\u0DB1\u0DBA", provinceId: "NP", lat: 9.6615, lng: 80.0255, svgX: 112, svgY: 42 },
  { id: "kilinochchi", name: "Kilinochchi", nameSi: "\u0D9A\u0DD2\u0DBD\u0DD2\u0DB1\u0DDC\u0DA0\u0DCA\u0DA0\u0DD2\u0DBA", provinceId: "NP", lat: 9.3803, lng: 80.377, svgX: 128, svgY: 78 },
  { id: "mannar", name: "Mannar", nameSi: "\u0DB8\u0DB1\u0DCA\u0DB1\u0DCF\u0DBB\u0DB8", provinceId: "NP", lat: 8.981, lng: 79.9044, svgX: 92, svgY: 116 },
  { id: "vavuniya", name: "Vavuniya", nameSi: "\u0DC0\u0DC0\u0DD4\u0DB1\u0DD2\u0DBA\u0DCF\u0DC0", provinceId: "NP", lat: 8.7542, lng: 80.4982, svgX: 145, svgY: 128 },
  { id: "mullaitivu", name: "Mullaitivu", nameSi: "\u0DB8\u0DD4\u0DBD\u0DAD\u0DD2\u0DC0\u0DCA", provinceId: "NP", lat: 9.2671, lng: 80.8142, svgX: 162, svgY: 96 },
  { id: "trincomalee", name: "Trincomalee", nameSi: "\u0DAD\u0DCA\u200D\u0DBB\u0DD2\u0D9A\u0DD4\u0DAB\u0DCF\u0DB8\u0DBD\u0DBA", provinceId: "EP", lat: 8.5874, lng: 81.2152, svgX: 196, svgY: 142 },
  { id: "anuradhapura", name: "Anuradhapura", nameSi: "\u0D85\u0DB1\u0DD4\u0DBB\u0DCF\u0DB0\u0DB4\u0DD4\u0DBB\u0DBA", provinceId: "NCP", lat: 8.3114, lng: 80.4037, svgX: 138, svgY: 174 },
  { id: "polonnaruwa", name: "Polonnaruwa", nameSi: "\u0DB4\u0DDC\u0DC5\u0DDC\u0DB1\u0DCA\u0DB1\u0DBB\u0DD4\u0DC0", provinceId: "NCP", lat: 7.9403, lng: 81.0188, svgX: 190, svgY: 206 },
  { id: "puttalam", name: "Puttalam", nameSi: "\u0DB4\u0DD4\u0DAD\u0DCA\u0DAD\u0DBD\u0DB8", provinceId: "NWP", lat: 8.0362, lng: 79.8283, svgX: 84, svgY: 204 },
  { id: "batticaloa", name: "Batticaloa", nameSi: "\u0DB8\u0DA9\u0D9A\u0DBD\u0DB4\u0DD4\u0DC0", provinceId: "EP", lat: 7.731, lng: 81.6747, svgX: 244, svgY: 230 },
  { id: "kurunegala", name: "Kurunegala", nameSi: "\u0D9A\u0DD4\u0DBB\u0DD4\u0DAB\u0DD1\u0D9C\u0DBD", provinceId: "NWP", lat: 7.4863, lng: 80.3647, svgX: 124, svgY: 256 },
  { id: "matale", name: "Matale", nameSi: "\u0DB8\u0DCF\u0DAD\u0DBD\u0DDA", provinceId: "CP", lat: 7.4675, lng: 80.6234, svgX: 158, svgY: 260 },
  { id: "ampara", name: "Ampara", nameSi: "\u0D85\u0DB8\u0DCA\u0DB4\u0DCF\u0DBB", provinceId: "EP", lat: 7.2975, lng: 81.682, svgX: 246, svgY: 288 },
  { id: "kandy", name: "Kandy", nameSi: "\u0DB8\u0DC4\u0DB1\u0DD4\u0DC0\u0DBB", provinceId: "CP", lat: 7.2906, lng: 80.6337, svgX: 156, svgY: 294 },
  { id: "gampaha", name: "Gampaha", nameSi: "\u0D9C\u0DB8\u0DCA\u0DB4\u0DC4", provinceId: "WP", lat: 7.084, lng: 80.0098, svgX: 90, svgY: 312 },
  { id: "kegalle", name: "Kegalle", nameSi: "\u0D9A\u0DD1\u0D9C\u0DBD\u0DCA\u0DBD", provinceId: "SGP", lat: 7.2513, lng: 80.3464, svgX: 128, svgY: 304 },
  { id: "badulla", name: "Badulla", nameSi: "\u0DB6\u0DAF\u0DD4\u0DBD\u0DCA\u0DBD", provinceId: "UP", lat: 6.9934, lng: 81.055, svgX: 202, svgY: 326 },
  { id: "colombo", name: "Colombo", nameSi: "\u0D9A\u0DDC\u0DC5\u0DB9", provinceId: "WP", lat: 6.9271, lng: 79.8612, svgX: 84, svgY: 338 },
  { id: "nuwaraeliya", name: "Nuwara Eliya", nameSi: "\u0DB1\u0DD4\u0DC0\u0DBB\u0D91\u0DC5\u0DD2\u0DBA", provinceId: "CP", lat: 6.9497, lng: 80.7891, svgX: 170, svgY: 334 },
  { id: "monaragala", name: "Monaragala", nameSi: "\u0DB8\u0DDC\u0DAB\u0DBB\u0DCF\u0D9C\u0DBD", provinceId: "UP", lat: 6.8728, lng: 81.3507, svgX: 228, svgY: 356 },
  { id: "kalutara", name: "Kalutara", nameSi: "\u0D9A\u0DC5\u0DD4\u0DAD\u0DBB", provinceId: "WP", lat: 6.5854, lng: 79.9607, svgX: 96, svgY: 374 },
  { id: "ratnapura", name: "Ratnapura", nameSi: "\u0DBB\u0DAD\u0DCA\u0DB1\u0DB4\u0DD4\u0DBB", provinceId: "SGP", lat: 6.6828, lng: 80.3992, svgX: 144, svgY: 374 },
  { id: "hambantota", name: "Hambantota", nameSi: "\u0DC4\u0DB8\u0DCA\u0DB6\u0DB1\u0DCA\u0DAD\u0DDC\u0DA7", provinceId: "SP", lat: 6.1429, lng: 81.1212, svgX: 212, svgY: 416 },
  { id: "galle", name: "Galle", nameSi: "\u0D9C\u0DCF\u0DBD\u0DCA\u0DBD", provinceId: "SP", lat: 6.0535, lng: 80.221, svgX: 118, svgY: 422 },
  { id: "matara", name: "Matara", nameSi: "\u0DB8\u0DCF\u0DAD\u0DBB", provinceId: "SP", lat: 5.9549, lng: 80.555, svgX: 158, svgY: 438 }
];
var INTERNATIONAL_HUBS = [
  { id: "sl-colombo", label: "Colombo HQ", country: "Sri Lanka", lat: 6.9271, lng: 79.8612, students: 1842, activePapers: 4 },
  { id: "sl-kandy", label: "Kandy Hub", country: "Sri Lanka", lat: 7.2906, lng: 80.6337, students: 914, activePapers: 4 },
  { id: "ae-dubai", label: "Dubai Cohort", country: "UAE", lat: 25.2048, lng: 55.2708, students: 164, activePapers: 2 },
  { id: "sg-singapore", label: "Singapore", country: "Singapore", lat: 1.3521, lng: 103.8198, students: 82, activePapers: 1 },
  { id: "uk-london", label: "London", country: "United Kingdom", lat: 51.5072, lng: -0.1276, students: 129, activePapers: 2 },
  { id: "au-melbourne", label: "Melbourne", country: "Australia", lat: -37.8136, lng: 144.9631, students: 112, activePapers: 1 },
  { id: "jp-tokyo", label: "Tokyo", country: "Japan", lat: 35.6762, lng: 139.6503, students: 46, activePapers: 1 }
];
var CURRICULA = [
  { id: "SL_AL", label: "G.C.E. Advanced Level", short: "A/L", labelSi: "\u0D8B\u0DC3\u0DC3\u0DCA \u0DB4\u0DD9\u0DC5" },
  { id: "SL_OL", label: "G.C.E. Ordinary Level", short: "O/L", labelSi: "\u0DC3\u0DCF\u0DB8\u0DCF\u0DB1\u0DCA\u200D\u0DBA \u0DB4\u0DD9\u0DC5" },
  { id: "EDEXCEL", label: "Pearson Edexcel (IAL / IGCSE)", short: "Edexcel", labelSi: "Edexcel" },
  { id: "CAMBRIDGE", label: "Cambridge AS / A-Level", short: "Cambridge", labelSi: "Cambridge" }
];
var SUBJECTS = [
  { id: "physics", code: "PHY", name: "Physics", nameSi: "\u0DB7\u0DDE\u0DAD\u0DD2\u0D9A \u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0", curriculum: "SL_AL", streams: ["PHYSICAL_SCIENCE", "BIOLOGICAL_SCIENCE"], color: "#2563EB", nationalMean: 54.2, nationalStdDev: 16.4 },
  { id: "chemistry", code: "CHM", name: "Chemistry", nameSi: "\u0DBB\u0DC3\u0DCF\u0DBA\u0DB1 \u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0", curriculum: "SL_AL", streams: ["PHYSICAL_SCIENCE", "BIOLOGICAL_SCIENCE"], color: "#059669", nationalMean: 51.8, nationalStdDev: 17.1 },
  { id: "combined-maths", code: "CMT", name: "Combined Mathematics", nameSi: "\u0DC3\u0D82\u0DBA\u0DD4\u0D9A\u0DCA\u0DAD \u0D9C\u0DAB\u0DD2\u0DAD\u0DBA", curriculum: "SL_AL", streams: ["PHYSICAL_SCIENCE"], color: "#4F46E5", nationalMean: 48.6, nationalStdDev: 19.2 },
  { id: "biology", code: "BIO", name: "Biology", nameSi: "\u0DA2\u0DD3\u0DC0 \u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0", curriculum: "SL_AL", streams: ["BIOLOGICAL_SCIENCE"], color: "#16A34A", nationalMean: 53.5, nationalStdDev: 15.8 },
  { id: "ict", code: "ICT", name: "ICT", nameSi: "\u0DAD\u0DDC\u0DBB\u0DAD\u0DD4\u0DBB\u0DD4 \u0DAD\u0DCF\u0D9A\u0DCA\u0DC2\u0DAB\u0DBA", curriculum: "SL_AL", streams: ["PHYSICAL_SCIENCE", "TECHNOLOGY", "COMMERCE", "ARTS"], color: "#0EA5E9", nationalMean: 56, nationalStdDev: 15.2 },
  { id: "accounting", code: "ACC", name: "Accounting", nameSi: "\u0D9C\u0DD2\u0DAB\u0DD4\u0DB8\u0DCA\u0D9A\u0DBB\u0DAB\u0DBA", curriculum: "SL_AL", streams: ["COMMERCE"], color: "#D97706", nationalMean: 55.3, nationalStdDev: 16.8 },
  { id: "economics", code: "ECO", name: "Economics", nameSi: "\u0D86\u0DBB\u0DCA\u0DAE\u0DD2\u0D9A \u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0", curriculum: "SL_AL", streams: ["COMMERCE", "ARTS"], color: "#B45309", nationalMean: 52.1, nationalStdDev: 14.9 },
  { id: "business", code: "BST", name: "Business Studies", nameSi: "\u0DC0\u0DCA\u200D\u0DBA\u0DCF\u0DB4\u0DCF\u0DBB \u0D85\u0DB0\u0DCA\u200D\u0DBA\u0DBA\u0DB1\u0DBA", curriculum: "SL_AL", streams: ["COMMERCE"], color: "#7C3AED", nationalMean: 57.4, nationalStdDev: 14.1 },
  { id: "sinhala", code: "SIN", name: "Sinhala", nameSi: "\u0DC3\u0DD2\u0D82\u0DC4\u0DBD", curriculum: "SL_AL", streams: ["ARTS"], color: "#DC2626", nationalMean: 59.2, nationalStdDev: 13.7 },
  { id: "political-science", code: "POL", name: "Political Science", nameSi: "\u0DAF\u0DDA\u0DC1\u0DB4\u0DCF\u0DBD\u0DB1 \u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0", curriculum: "SL_AL", streams: ["ARTS"], color: "#64748B", nationalMean: 54, nationalStdDev: 15 },
  { id: "ol-maths", code: "OLM", name: "Mathematics (O/L)", nameSi: "\u0D9C\u0DAB\u0DD2\u0DAD\u0DBA (\u0DC3\u0DCF.\u0DB4\u0DD9\u0DC5)", curriculum: "SL_OL", streams: ["OL_GENERAL"], color: "#2563EB", nationalMean: 55, nationalStdDev: 18 },
  { id: "ol-science", code: "OLS", name: "Science (O/L)", nameSi: "\u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0 (\u0DC3\u0DCF.\u0DB4\u0DD9\u0DC5)", curriculum: "SL_OL", streams: ["OL_GENERAL"], color: "#059669", nationalMean: 57, nationalStdDev: 16 },
  { id: "edexcel-physics", code: "EPY", name: "Edexcel IAL Physics", nameSi: "Edexcel Physics", curriculum: "EDEXCEL", streams: ["INTERNATIONAL"], color: "#2563EB", nationalMean: 62, nationalStdDev: 14 },
  { id: "cambridge-maths", code: "CMM", name: "Cambridge A-Level Maths", nameSi: "Cambridge Maths", curriculum: "CAMBRIDGE", streams: ["INTERNATIONAL"], color: "#4F46E5", nationalMean: 64, nationalStdDev: 13.5 }
];
var EXAM_CENTERS = [
  { id: "c001", name: "Meridian Hall \u2014 Nugegoda", city: "Nugegoda", districtId: "colombo", provinceId: "WP", address: "High Level Rd, Nugegoda", phone: "011 282 4100", telegramHandle: "@MeridianNugegoda", mapsUrl: "https://maps.google.com/?q=Nugegoda+Sri+Lanka", openDays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], slots: ["07:30 - 12:30", "13:00 - 18:00"], capacity: 450, active: true },
  { id: "c002", name: "Summit Hall \u2014 Kurunegala", city: "Kurunegala", districtId: "kurunegala", provinceId: "NWP", address: "Colombo Rd, Kurunegala", phone: "037 222 1400", telegramHandle: "@MeridianKurunegala", mapsUrl: "https://maps.google.com/?q=Kurunegala+Sri+Lanka", openDays: ["Tu", "We", "Th", "Fr", "Sa", "Su"], slots: ["07:30 - 12:30", "13:00 - 18:00"], capacity: 380, active: true },
  { id: "c003", name: "Hillside Center \u2014 Kandy", city: "Kandy", districtId: "kandy", provinceId: "CP", address: "Peradeniya Rd, Kandy", phone: "081 223 4820", telegramHandle: "@MeridianKandy", mapsUrl: "https://maps.google.com/?q=Kandy+Sri+Lanka", openDays: ["Mo", "Tu", "We", "Th", "Fr", "Sa"], slots: ["07:30 - 12:30", "13:00 - 18:00"], capacity: 340, active: true },
  { id: "c004", name: "Sabaragamuwa Hub \u2014 Kegalle", city: "Kegalle", districtId: "kegalle", provinceId: "SGP", address: "Main St, Kegalle", phone: "035 222 3910", telegramHandle: "@MeridianKegalle", mapsUrl: "https://maps.google.com/?q=Kegalle+Sri+Lanka", openDays: ["Mo", "We", "Th", "Sa", "Su"], slots: ["08:00 - 13:00", "13:30 - 18:30"], capacity: 260, active: true },
  { id: "c005", name: "Metro Campus \u2014 Gampaha", city: "Gampaha", districtId: "gampaha", provinceId: "WP", address: "Yakkala Rd, Gampaha", phone: "033 222 8840", telegramHandle: "@MeridianGampaha", mapsUrl: "https://maps.google.com/?q=Gampaha+Sri+Lanka", openDays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], slots: ["07:30 - 12:30", "13:00 - 18:00"], capacity: 400, active: true },
  { id: "c006", name: "Fort Academy \u2014 Galle", city: "Galle", districtId: "galle", provinceId: "SP", address: "Wakwella Rd, Galle", phone: "091 224 1900", telegramHandle: "@MeridianGalle", mapsUrl: "https://maps.google.com/?q=Galle+Sri+Lanka", openDays: ["Mo", "Tu", "Th", "Fr", "Sa", "Su"], slots: ["07:30 - 12:30", "13:00 - 18:00"], capacity: 310, active: true },
  { id: "c007", name: "Southern Wing \u2014 Matara", city: "Matara", districtId: "matara", provinceId: "SP", address: "Anagarika Dharmapala Mw, Matara", phone: "041 222 6700", telegramHandle: "@MeridianMatara", mapsUrl: "https://maps.google.com/?q=Matara+Sri+Lanka", openDays: ["Tu", "We", "Fr", "Sa", "Su"], slots: ["08:00 - 13:00", "13:30 - 18:30"], capacity: 280, active: true },
  { id: "c008", name: "Kelani Hall \u2014 Kiribathgoda", city: "Kiribathgoda", districtId: "gampaha", provinceId: "WP", address: "Kandy Rd, Kiribathgoda", phone: "011 291 3400", telegramHandle: "@MeridianKiribathgoda", mapsUrl: "https://maps.google.com/?q=Kiribathgoda+Sri+Lanka", openDays: ["Mo", "We", "Fr", "Sa"], slots: ["08:00 - 13:00", "13:30 - 18:30"], capacity: 240, active: true },
  { id: "c009", name: "North Center \u2014 Jaffna", city: "Jaffna", districtId: "jaffna", provinceId: "NP", address: "Hospital Rd, Jaffna", phone: "021 222 4510", telegramHandle: "@MeridianJaffna", mapsUrl: "https://maps.google.com/?q=Jaffna+Sri+Lanka", openDays: ["Tu", "Th", "Sa", "Su"], slots: ["08:00 - 13:00", "13:30 - 18:30"], capacity: 220, active: true },
  { id: "c010", name: "Coastal Hub \u2014 Kalutara", city: "Kalutara", districtId: "kalutara", provinceId: "WP", address: "Galle Rd, Kalutara South", phone: "034 222 7100", telegramHandle: "@MeridianKalutara", mapsUrl: "https://maps.google.com/?q=Kalutara+Sri+Lanka", openDays: ["Mo", "We", "Th", "Sa"], slots: ["08:00 - 13:00", "13:30 - 18:30"], capacity: 210, active: true },
  { id: "c011", name: "Lagoon Center \u2014 Negombo", city: "Negombo", districtId: "gampaha", provinceId: "WP", address: "Maristella Rd, Negombo", phone: "031 223 1180", telegramHandle: "@MeridianNegombo", mapsUrl: "https://maps.google.com/?q=Negombo+Sri+Lanka", openDays: ["Tu", "Th", "Fr", "Sa"], slots: ["08:00 - 13:00", "13:30 - 18:30"], capacity: 200, active: true },
  { id: "c012", name: "Unity Hall \u2014 Horana", city: "Horana", districtId: "kalutara", provinceId: "WP", address: "Ratnapura Rd, Horana", phone: "034 226 1240", telegramHandle: "@MeridianHorana", mapsUrl: "https://maps.google.com/?q=Horana+Sri+Lanka", openDays: ["Tu", "Fr", "Sa", "Su"], slots: ["08:00 - 13:00"], capacity: 180, active: true },
  { id: "c013", name: "Rajarata Hub \u2014 Anuradhapura", city: "Anuradhapura", districtId: "anuradhapura", provinceId: "NCP", address: "Maithripala Senanayake Mw, Anuradhapura", phone: "025 222 5090", telegramHandle: "@MeridianAnuradhapura", mapsUrl: "https://maps.google.com/?q=Anuradhapura+Sri+Lanka", openDays: ["Mo", "Tu", "Th", "Sa", "Su"], slots: ["07:30 - 12:30", "13:00 - 18:00"], capacity: 260, active: true },
  { id: "c014", name: "Gem City Hall \u2014 Ratnapura", city: "Ratnapura", districtId: "ratnapura", provinceId: "SGP", address: "Colombo Rd, Ratnapura", phone: "045 222 4400", telegramHandle: "@MeridianRatnapura", mapsUrl: "https://maps.google.com/?q=Ratnapura+Sri+Lanka", openDays: ["Mo", "We", "Fr", "Sa", "Su"], slots: ["08:00 - 13:00", "13:30 - 18:30"], capacity: 240, active: true },
  { id: "c015", name: "Uva Heights \u2014 Badulla", city: "Badulla", districtId: "badulla", provinceId: "UP", address: "Lower St, Badulla", phone: "055 222 6120", telegramHandle: "@MeridianBadulla", mapsUrl: "https://maps.google.com/?q=Badulla+Sri+Lanka", openDays: ["Tu", "Th", "Fr", "Sa"], slots: ["08:00 - 13:00", "13:30 - 18:30"], capacity: 200, active: true },
  { id: "c016", name: "Heritage Hall \u2014 Matale", city: "Matale", districtId: "matale", provinceId: "CP", address: "Trincomalee St, Matale", phone: "066 222 3310", telegramHandle: "@MeridianMatale", mapsUrl: "https://maps.google.com/?q=Matale+Sri+Lanka", openDays: ["Mo", "We", "Sa"], slots: ["08:00 - 13:00"], capacity: 160, active: true },
  { id: "c017", name: "Eastern Wing \u2014 Batticaloa", city: "Batticaloa", districtId: "batticaloa", provinceId: "EP", address: "Bar Rd, Batticaloa", phone: "065 222 7290", telegramHandle: "@MeridianBatticaloa", mapsUrl: "https://maps.google.com/?q=Batticaloa+Sri+Lanka", openDays: ["Tu", "Th", "Sa"], slots: ["08:00 - 13:00"], capacity: 170, active: true },
  { id: "c018", name: "Harbor Center \u2014 Trincomalee", city: "Trincomalee", districtId: "trincomalee", provinceId: "EP", address: "Central Rd, Trincomalee", phone: "026 222 1980", telegramHandle: "@MeridianTrinco", mapsUrl: "https://maps.google.com/?q=Trincomalee+Sri+Lanka", openDays: ["We", "Sa", "Su"], slots: ["08:00 - 13:00"], capacity: 150, active: true },
  { id: "c019", name: "East Plains \u2014 Ampara", city: "Ampara", districtId: "ampara", provinceId: "EP", address: "D.S. Senanayake St, Ampara", phone: "063 222 4190", telegramHandle: "@MeridianAmpara", mapsUrl: "https://maps.google.com/?q=Ampara+Sri+Lanka", openDays: ["Mo", "Th", "Sa"], slots: ["08:00 - 13:00"], capacity: 150, active: true },
  { id: "c020", name: "Wayamba West \u2014 Chilaw", city: "Chilaw", districtId: "puttalam", provinceId: "NWP", address: "Kurunegala Rd, Chilaw", phone: "032 222 3020", telegramHandle: "@MeridianChilaw", mapsUrl: "https://maps.google.com/?q=Chilaw+Sri+Lanka", openDays: ["Tu", "Fr", "Sa"], slots: ["08:00 - 13:00"], capacity: 150, active: true },
  { id: "c021", name: "Kings Hall \u2014 Polonnaruwa", city: "Polonnaruwa", districtId: "polonnaruwa", provinceId: "NCP", address: "Kaduruwela, Polonnaruwa", phone: "027 222 5440", telegramHandle: "@MeridianPolonnaruwa", mapsUrl: "https://maps.google.com/?q=Polonnaruwa+Sri+Lanka", openDays: ["Mo", "We", "Sa"], slots: ["08:00 - 13:00"], capacity: 160, active: true },
  { id: "c022", name: "Highland Center \u2014 Nuwara Eliya", city: "Nuwara Eliya", districtId: "nuwaraeliya", provinceId: "CP", address: "Lawson St, Nuwara Eliya", phone: "052 222 3870", telegramHandle: "@MeridianNuwaraEliya", mapsUrl: "https://maps.google.com/?q=Nuwara+Eliya+Sri+Lanka", openDays: ["Mo", "Th", "Su"], slots: ["08:30 - 13:30"], capacity: 140, active: true },
  { id: "c023", name: "Ruhuna Hall \u2014 Tangalle", city: "Tangalle", districtId: "hambantota", provinceId: "SP", address: "Beliatta Rd, Tangalle", phone: "047 224 0900", telegramHandle: "@MeridianTangalle", mapsUrl: "https://maps.google.com/?q=Tangalle+Sri+Lanka", openDays: ["We", "Fr", "Su"], slots: ["08:00 - 13:00"], capacity: 150, active: true },
  { id: "c024", name: "Wellassa Hall \u2014 Monaragala", city: "Monaragala", districtId: "monaragala", provinceId: "UP", address: "Wellawaya Rd, Monaragala", phone: "055 227 6110", telegramHandle: "@MeridianMonaragala", mapsUrl: "https://maps.google.com/?q=Monaragala+Sri+Lanka", openDays: ["Tu", "Sa", "Su"], slots: ["08:00 - 13:00"], capacity: 140, active: true },
  { id: "c025", name: "Vanni Center \u2014 Vavuniya", city: "Vavuniya", districtId: "vavuniya", provinceId: "NP", address: "Station Rd, Vavuniya", phone: "024 222 5030", telegramHandle: "@MeridianVavuniya", mapsUrl: "https://maps.google.com/?q=Vavuniya+Sri+Lanka", openDays: ["We", "Sa"], slots: ["08:30 - 13:30"], capacity: 130, active: true },
  { id: "c026", name: "Town Hall \u2014 Bandarawela", city: "Bandarawela", districtId: "badulla", provinceId: "UP", address: "Badulla Rd, Bandarawela", phone: "057 222 2910", telegramHandle: "@MeridianBandarawela", mapsUrl: "https://maps.google.com/?q=Bandarawela+Sri+Lanka", openDays: ["Mo", "Fr", "Su"], slots: ["08:00 - 13:00"], capacity: 160, active: true },
  { id: "c027", name: "Gateway \u2014 Panadura", city: "Panadura", districtId: "kalutara", provinceId: "WP", address: "Galle Rd, Panadura", phone: "038 223 7100", telegramHandle: "@MeridianPanadura", mapsUrl: "https://maps.google.com/?q=Panadura+Sri+Lanka", openDays: ["Mo", "We", "Fr", "Sa"], slots: ["07:30 - 12:30", "13:00 - 18:00"], capacity: 210, active: true },
  { id: "c028", name: "Central \u2014 Kuliyapitiya", city: "Kuliyapitiya", districtId: "kurunegala", provinceId: "NWP", address: "Madampe Rd, Kuliyapitiya", phone: "037 228 1900", telegramHandle: "@MeridianKuliyapitiya", mapsUrl: "https://maps.google.com/?q=Kuliyapitiya+Sri+Lanka", openDays: ["Tu", "Th", "Sa"], slots: ["08:00 - 13:00"], capacity: 150, active: true },
  { id: "c029", name: "Junction Hall \u2014 Avissawella", city: "Avissawella", districtId: "colombo", provinceId: "WP", address: "High Level Rd, Avissawella", phone: "036 222 2410", telegramHandle: "@MeridianAvissawella", mapsUrl: "https://maps.google.com/?q=Avissawella+Sri+Lanka", openDays: ["Tu", "Fr", "Su"], slots: ["08:00 - 13:00"], capacity: 150, active: true },
  { id: "c030", name: "Sathra Hall \u2014 Embilipitiya", city: "Embilipitiya", districtId: "ratnapura", provinceId: "SGP", address: "Nonagama Rd, Embilipitiya", phone: "047 223 0200", telegramHandle: "@MeridianEmbilipitiya", mapsUrl: "https://maps.google.com/?q=Embilipitiya+Sri+Lanka", openDays: ["Mo", "Th", "Sa"], slots: ["08:00 - 13:00"], capacity: 160, active: true },
  { id: "c031", name: "Kadawatha Annex", city: "Kadawatha", districtId: "gampaha", provinceId: "WP", address: "Kandy Rd, Kadawatha", phone: "011 292 6100", telegramHandle: "@MeridianKadawatha", mapsUrl: "https://maps.google.com/?q=Kadawatha+Sri+Lanka", openDays: ["Mo", "Tu", "Th", "Sa"], slots: ["08:00 - 13:00", "13:30 - 18:30"], capacity: 200, active: true },
  { id: "c032", name: "Ambalangoda Coastal", city: "Ambalangoda", districtId: "galle", provinceId: "SP", address: "Galle Rd, Ambalangoda", phone: "091 225 6010", telegramHandle: "@MeridianAmbalangoda", mapsUrl: "https://maps.google.com/?q=Ambalangoda+Sri+Lanka", openDays: ["We", "Fr", "Su"], slots: ["08:00 - 13:00"], capacity: 140, active: true },
  { id: "c033", name: "Gampola Town Hall", city: "Gampola", districtId: "kandy", provinceId: "CP", address: "Kandy Rd, Gampola", phone: "081 235 1290", telegramHandle: "@MeridianGampola", mapsUrl: "https://maps.google.com/?q=Gampola+Sri+Lanka", openDays: ["Tu", "Fr", "Sa"], slots: ["08:00 - 13:00"], capacity: 140, active: true },
  { id: "c034", name: "Dambulla Hub", city: "Dambulla", districtId: "matale", provinceId: "CP", address: "Kandy Rd, Dambulla", phone: "066 228 4110", telegramHandle: "@MeridianDambulla", mapsUrl: "https://maps.google.com/?q=Dambulla+Sri+Lanka", openDays: ["Th", "Sa", "Su"], slots: ["08:00 - 13:00"], capacity: 150, active: true },
  { id: "c035", name: "Puttalam Annex", city: "Puttalam", districtId: "puttalam", provinceId: "NWP", address: "Kurunegala Rd, Puttalam", phone: "032 226 5100", telegramHandle: "@MeridianPuttalam", mapsUrl: "https://maps.google.com/?q=Puttalam+Sri+Lanka", openDays: ["We", "Sa"], slots: ["08:00 - 13:00"], capacity: 120, active: true },
  { id: "c036", name: "Maharagama Center", city: "Maharagama", districtId: "colombo", provinceId: "WP", address: "Dehiwala Rd, Maharagama", phone: "011 285 0900", telegramHandle: "@MeridianMaharagama", mapsUrl: "https://maps.google.com/?q=Maharagama+Sri+Lanka", openDays: ["Mo", "Tu", "We", "Fr", "Sa"], slots: ["07:30 - 12:30", "13:00 - 18:00"], capacity: 250, active: true },
  { id: "c037", name: "Homagama Study Hub", city: "Homagama", districtId: "colombo", provinceId: "WP", address: "Pitipana, Homagama", phone: "011 289 5120", telegramHandle: "@MeridianHomagama", mapsUrl: "https://maps.google.com/?q=Homagama+Sri+Lanka", openDays: ["Tu", "Th", "Sa", "Su"], slots: ["08:00 - 13:00"], capacity: 180, active: true },
  { id: "c038", name: "Mathugama Annex", city: "Mathugama", districtId: "kalutara", provinceId: "WP", address: "Aluthgama Rd, Mathugama", phone: "034 224 7200", telegramHandle: "@MeridianMathugama", mapsUrl: "https://maps.google.com/?q=Mathugama+Sri+Lanka", openDays: ["We", "Su"], slots: ["08:00 - 13:00"], capacity: 120, active: true },
  { id: "c039", name: "Galgamuwa Hall", city: "Galgamuwa", districtId: "kurunegala", provinceId: "NWP", address: "Anuradhapura Rd, Galgamuwa", phone: "037 225 3200", telegramHandle: "@MeridianGalgamuwa", mapsUrl: "https://maps.google.com/?q=Galgamuwa+Sri+Lanka", openDays: ["Th", "Sa"], slots: ["08:00 - 13:00"], capacity: 120, active: true },
  { id: "c040", name: "Balangoda Center", city: "Balangoda", districtId: "ratnapura", provinceId: "SGP", address: "Barnes Ratwatte Mw, Balangoda", phone: "045 228 7300", telegramHandle: "@MeridianBalangoda", mapsUrl: "https://maps.google.com/?q=Balangoda+Sri+Lanka", openDays: ["Fr", "Su"], slots: ["08:00 - 13:00"], capacity: 120, active: true },
  { id: "c041", name: "Mawanella Center", city: "Mawanella", districtId: "kegalle", provinceId: "SGP", address: "Kandy Rd, Mawanella", phone: "035 224 6200", telegramHandle: "@MeridianMawanella", mapsUrl: "https://maps.google.com/?q=Mawanella+Sri+Lanka", openDays: ["We", "Sa"], slots: ["08:00 - 13:00"], capacity: 140, active: true },
  { id: "c042", name: "Mannar Coastal", city: "Mannar", districtId: "mannar", provinceId: "NP", address: "Main St, Mannar", phone: "023 222 2410", telegramHandle: "@MeridianMannar", mapsUrl: "https://maps.google.com/?q=Mannar+Sri+Lanka", openDays: ["Sa", "Su"], slots: ["08:30 - 13:30"], capacity: 100, active: true },
  { id: "c043", name: "Kilinochchi Annex", city: "Kilinochchi", districtId: "kilinochchi", provinceId: "NP", address: "A9 Rd, Kilinochchi", phone: "021 228 5100", telegramHandle: "@MeridianKilinochchi", mapsUrl: "https://maps.google.com/?q=Kilinochchi+Sri+Lanka", openDays: ["Sa"], slots: ["08:30 - 13:30"], capacity: 100, active: true },
  { id: "c044", name: "Mullaitivu Study Room", city: "Mullaitivu", districtId: "mullaitivu", provinceId: "NP", address: "Puthukkudiyiruppu Rd, Mullaitivu", phone: "021 229 0100", telegramHandle: "@MeridianMullaitivu", mapsUrl: "https://maps.google.com/?q=Mullaitivu+Sri+Lanka", openDays: ["Su"], slots: ["08:30 - 13:30"], capacity: 90, active: true },
  { id: "c045", name: "Tissamaharama Hall", city: "Tissamaharama", districtId: "hambantota", provinceId: "SP", address: "Main St, Tissamaharama", phone: "047 223 7100", telegramHandle: "@MeridianTissa", mapsUrl: "https://maps.google.com/?q=Tissamaharama+Sri+Lanka", openDays: ["Tu", "Sa"], slots: ["08:00 - 13:00"], capacity: 120, active: true },
  { id: "c046", name: "Online Island-Wide", city: "Online", districtId: "colombo", provinceId: "WP", address: "Live Web Exam Hall & PDF Upload", phone: "011 282 4199", telegramHandle: "@MeridianOnline", mapsUrl: "https://maps.google.com/?q=Colombo+Sri+Lanka", openDays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], slots: ["Flexible Live Window"], capacity: 25e3, active: true }
];
var TODAY_DAY_CODE = (() => {
  const map = {
    0: "Su",
    1: "Mo",
    2: "Tu",
    3: "We",
    4: "Th",
    5: "Fr",
    6: "Sa"
  };
  return map[(/* @__PURE__ */ new Date()).getDay()];
})();

// ../../packages/shared/src/analytics.ts
function estimateAlGrade(percentage) {
  if (percentage >= 75) return "A";
  if (percentage >= 65) return "B";
  if (percentage >= 55) return "C";
  if (percentage >= 35) return "S";
  return "F";
}
function computeMeanAndStdDev(values) {
  if (values.length === 0) return { mean: 0, stdDev: 1 };
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  return { mean, stdDev: stdDev > 1e-4 ? stdDev : 1 };
}
function calculateZScore(score, mean, stdDev) {
  const s = stdDev > 1e-4 ? stdDev : 1;
  return Number(((score - mean) / s).toFixed(4));
}
function assignCompetitionRanks(items) {
  const sorted = [...items].sort((a, b) => b.score - a.score);
  const rankMap = /* @__PURE__ */ new Map();
  let prevScore = null;
  let currentRank = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (prevScore === null || sorted[i].score !== prevScore) {
      currentRank = i + 1;
      prevScore = sorted[i].score;
    }
    rankMap.set(sorted[i].id, currentRank);
  }
  return rankMap;
}
function calculatePaperRewardPoints(input) {
  const total = Math.max(1, input.totalStudents);
  const islandPct = 1 - (Math.max(1, input.islandRank) - 1) / total;
  const classPct = 1 - (Math.max(1, input.classRank) - 1) / total;
  const districtPts = input.districtRank <= 1 ? 15 : input.districtRank <= 3 ? 12 : input.districtRank <= 10 ? 8 : input.districtRank <= 25 ? 5 : 2;
  const islandPts = Math.round(Math.max(5, Math.min(50, islandPct * 50)));
  const classPts = Math.round(Math.max(2, Math.min(20, classPct * 20)));
  const improvePts = input.improvementPct && input.improvementPct > 0 ? Math.round(Math.min(25, input.improvementPct * 1.5)) : 0;
  const schoolPts = input.isTopSchool ? 5 : 0;
  return Math.min(115, islandPts + classPts + districtPts + improvePts + schoolPts);
}
function computePaperReleaseStandings(submissions, maxTotalMarks) {
  const safeMax = Math.max(1, maxTotalMarks);
  const scored = submissions.map((sub) => {
    const total = Number(((sub.mcqScore || 0) + (sub.partTwoScore || 0)).toFixed(2));
    const percentage = Number(Math.min(100, total / safeMax * 100).toFixed(2));
    return { sub, total, percentage };
  });
  const { mean, stdDev } = computeMeanAndStdDev(scored.map((s) => s.percentage));
  const islandRanks = assignCompetitionRanks(scored.map((s) => ({ id: s.sub.id, score: s.total })));
  const byDistrict = /* @__PURE__ */ new Map();
  const byCenter = /* @__PURE__ */ new Map();
  const byBatch = /* @__PURE__ */ new Map();
  for (const s of scored) {
    const d = byDistrict.get(s.sub.districtId) || [];
    d.push({ id: s.sub.id, score: s.total });
    byDistrict.set(s.sub.districtId, d);
    const c = byCenter.get(s.sub.centerId) || [];
    c.push({ id: s.sub.id, score: s.total });
    byCenter.set(s.sub.centerId, c);
    const b = byBatch.get(s.sub.batchYear) || [];
    b.push({ id: s.sub.id, score: s.total });
    byBatch.set(s.sub.batchYear, b);
  }
  const districtRankMaps = new Map([...byDistrict.entries()].map(([k, v]) => [k, assignCompetitionRanks(v)]));
  const centerRankMaps = new Map([...byCenter.entries()].map(([k, v]) => [k, assignCompetitionRanks(v)]));
  const batchRankMaps = new Map([...byBatch.entries()].map(([k, v]) => [k, assignCompetitionRanks(v)]));
  const releasedAt = (/* @__PURE__ */ new Date()).toISOString();
  return scored.map(({ sub, total, percentage }) => {
    const islandRank = islandRanks.get(sub.id) || scored.length;
    const districtRank = districtRankMaps.get(sub.districtId)?.get(sub.id) || 1;
    const centerRank = centerRankMaps.get(sub.centerId)?.get(sub.id) || 1;
    const classRank = batchRankMaps.get(sub.batchYear)?.get(sub.id) || 1;
    const zScore = calculateZScore(percentage, mean, stdDev);
    const rewardEarned = calculatePaperRewardPoints({
      islandRank,
      classRank,
      districtRank,
      totalStudents: scored.length
    });
    return {
      ...sub,
      totalScore: total,
      percentage,
      grade: estimateAlGrade(percentage),
      zScore,
      islandRank,
      districtRank,
      centerRank,
      classRank,
      rewardEarned,
      status: "RELEASED",
      released: true,
      releasedAt
    };
  });
}
function calculateMarkerPayoutTotal(entries) {
  let pendingQaLkr = 0;
  let approvedLkr = 0;
  let paidLkr = 0;
  for (const e of entries) {
    if (e.status === "PAID") paidLkr += e.rateLkr;
    else if (e.status === "APPROVED") approvedLkr += e.rateLkr;
    else pendingQaLkr += e.rateLkr;
  }
  return {
    pendingQaLkr,
    approvedLkr,
    paidLkr,
    totalLkr: pendingQaLkr + approvedLkr + paidLkr
  };
}

// ../../packages/shared/src/security.ts
function sanitizeCsvCell(value) {
  const raw = value === null || value === void 0 ? "" : String(value);
  const trimmed = raw.replace(/\r?\n/g, " ");
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  if (/[",]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}
function buildSafeCsv(headers, rows) {
  const lines = [headers.map(sanitizeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(sanitizeCsvCell).join(","));
  }
  return lines.join("\n");
}

// ../../packages/shared/src/formTemplates.ts
var NOW = (/* @__PURE__ */ new Date()).toISOString();
var BUILT_IN_FORM_TEMPLATES = [
  {
    id: "tpl-admissions-nic",
    slug: "student-verification",
    title: "Student Admissions & NIC Verification",
    description: "Send your NIC photos, school, and center so we can unlock exam halls and issue your verified pass.",
    templateType: "ADMISSIONS_NIC",
    isPublic: false,
    requiresAuth: true,
    active: true,
    createdBy: "system",
    updatedAt: NOW,
    pages: [
      {
        id: "p1",
        title: "Identity & Contact",
        description: "Use the exact details that match your Sri Lankan NIC.",
        fields: [
          { id: "f_full_name", type: "short_text", label: "Full Name (with initials)", required: true, width: "full" },
          { id: "f_nic", type: "sl_nic", label: "NIC Number", placeholder: "200712345678 or 981234567V", required: true, width: "half" },
          { id: "f_phone", type: "sl_phone", label: "Mobile Number", placeholder: "0771234567", required: true, width: "half" },
          { id: "f_school", type: "short_text", label: "School", required: true, width: "full" }
        ]
      },
      {
        id: "p2",
        title: "Verification Documents",
        description: "Upload clear photos. Our team checks these within 24 hours.",
        fields: [
          { id: "f_photo", type: "file_upload", label: "Portrait Photo (white background)", required: true, acceptedMime: ["image/png", "image/jpeg", "image/webp"], maxSizeMb: 5 },
          { id: "f_nic_front", type: "file_upload", label: "NIC Front Side", required: true, acceptedMime: ["image/png", "image/jpeg", "image/webp", "application/pdf"], maxSizeMb: 8 },
          { id: "f_nic_back", type: "file_upload", label: "NIC Back Side", required: true, acceptedMime: ["image/png", "image/jpeg", "image/webp", "application/pdf"], maxSizeMb: 8 },
          { id: "f_sig", type: "signature_pad", label: "Student Declaration Signature", required: true }
        ]
      }
    ]
  },
  {
    id: "tpl-bank-slip",
    slug: "bank-slip-upload",
    title: "Bank-Slip Payment Upload",
    description: "Paid at a bank or CDM? Drop your slip here with your Student ID as the reference.",
    templateType: "BANK_SLIP_PAYMENT",
    isPublic: false,
    requiresAuth: true,
    active: true,
    createdBy: "system",
    updatedAt: NOW,
    pages: [
      {
        id: "p1",
        title: "Deposit Details",
        fields: [
          { id: "f_student_id", type: "short_text", label: "Student ID (Reference)", placeholder: "MRD-27-PHY-0108", required: true, width: "half" },
          { id: "f_bank", type: "select", label: "Bank", required: true, width: "half", options: ["Bank of Ceylon", "People's Bank", "Commercial Bank", "HNB", "Sampath Bank", "NSB"] },
          { id: "f_amount", type: "number", label: "Amount Paid (LKR)", required: true, width: "half" },
          { id: "f_paid_date", type: "date", label: "Deposit Date", required: true, width: "half" },
          { id: "f_slip_file", type: "file_upload", label: "Bank Slip Photo or PDF", required: true, acceptedMime: ["image/png", "image/jpeg", "image/webp", "application/pdf"], maxSizeMb: 10 },
          { id: "f_note", type: "long_text", label: "Class / Month Note", placeholder: "2027 Physics Paper Class \u2014 December", required: false }
        ]
      }
    ]
  },
  {
    id: "tpl-script-appeal",
    slug: "mark-correction-appeal",
    title: "Mark-Correction & Regrade Appeal",
    description: "Spot something off on your marked paper? Tell us which question needs a second look.",
    templateType: "SCRIPT_APPEAL",
    isPublic: false,
    requiresAuth: true,
    active: true,
    createdBy: "system",
    updatedAt: NOW,
    pages: [
      {
        id: "p1",
        title: "Paper & Question Details",
        fields: [
          { id: "f_paper_name", type: "short_text", label: "Paper Name / Number", required: true, width: "half" },
          { id: "f_part", type: "radio", label: "Section", required: true, width: "half", options: ["Part I (MCQ)", "Part II (Structured)", "Part II (Essay)", "Total Calculation"] },
          { id: "f_question_no", type: "short_text", label: "Question Number(s)", placeholder: "e.g. Q5 (b)", required: true },
          { id: "f_reason", type: "long_text", label: "Why should this be re-checked?", required: true },
          { id: "f_evidence", type: "file_upload", label: "Supporting Page Photo (optional)", required: false, acceptedMime: ["image/png", "image/jpeg", "application/pdf"], maxSizeMb: 10 }
        ]
      }
    ]
  },
  {
    id: "tpl-center-booking",
    slug: "center-seat-booking",
    title: "Exam Center & Seminar Seat Booking",
    description: "Grab a seat at your nearest hall for this week\u2019s physical paper or revision seminar.",
    templateType: "CENTER_BOOKING",
    isPublic: true,
    requiresAuth: true,
    active: true,
    createdBy: "system",
    updatedAt: NOW,
    pages: [
      {
        id: "p1",
        title: "Pick Your Hall & Slot",
        fields: [
          { id: "f_mode", type: "radio", label: "How are you sitting this paper?", required: true, options: ["Physical Exam Center", "Online Live Window"] },
          { id: "f_center_slot", type: "center_slot_picker", label: "Choose Center & Time Slot", required: true, seatCap: 150, condition: { fieldId: "f_mode", operator: "equals", value: "Physical Exam Center" } },
          { id: "f_need_tute", type: "radio", label: "Printed paper medium", required: true, options: ["Sinhala Medium", "English Medium", "Tamil Medium"] }
        ]
      }
    ]
  },
  {
    id: "tpl-survey-feedback",
    slug: "student-feedback-tute-issue",
    title: "Student Feedback & Tute Delivery Report",
    description: "Quick note about a class, teacher, or a missing/delayed tute pack.",
    templateType: "SURVEY_FEEDBACK",
    isPublic: true,
    requiresAuth: false,
    active: true,
    createdBy: "system",
    updatedAt: NOW,
    pages: [
      {
        id: "p1",
        title: "Tell us what is up",
        fields: [
          { id: "f_topic", type: "select", label: "Topic", required: true, options: ["Class Feedback", "Tute Delivery Issue", "Payment Help", "App Bug", "Scholarship Request"] },
          { id: "f_rating", type: "rating", label: "Overall Rating", required: false, maxRating: 5 },
          { id: "f_tracking", type: "short_text", label: "Speed Post / Courier Code", required: false, condition: { fieldId: "f_topic", operator: "equals", value: "Tute Delivery Issue" } },
          { id: "f_message", type: "long_text", label: "Details", placeholder: "Keep it short and clear so we can sort it fast.", required: true }
        ]
      }
    ]
  }
];

// ../../packages/server-core/auth.mjs
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import crypto from "node:crypto";
var _adminApp;
var _db;
var _auth;
function initFirebaseAdmin(firebaseConfig2) {
  if (!_adminApp) {
    _adminApp = getApps().length > 0 ? getApps()[0] : initializeApp({ projectId: firebaseConfig2.projectId });
    _auth = getAuth(_adminApp);
    _db = getFirestore(_adminApp, firebaseConfig2.firestoreDatabaseId);
    _db.settings({ ignoreUndefinedProperties: true });
  }
  return { app: _adminApp, auth: _auth, db: _db };
}
var OWNER_EMAILS = new Set(
  (process.env.OWNER_EMAIL || "aimssssff@gmail.com").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
);
var OWNER_EMAIL = [...OWNER_EMAILS][0] || "aimssssff@gmail.com";
var ROLE_RANK2 = {
  SUPER_ADMIN: 100,
  ACADEMY_DIRECTOR: 90,
  PROVINCIAL_COORDINATOR: 80,
  CENTER_HEAD: 70,
  SUBJECT_LEAD: 65,
  MARKING_PANELIST: 50,
  HALL_INVIGILATOR: 40,
  PARENT_GUARDIAN: 20,
  STUDENT: 10
};
var STAFF_ROLE_SET = /* @__PURE__ */ new Set([
  "SUPER_ADMIN",
  "ACADEMY_DIRECTOR",
  "PROVINCIAL_COORDINATOR",
  "CENTER_HEAD",
  "SUBJECT_LEAD",
  "MARKING_PANELIST",
  "HALL_INVIGILATOR"
]);
function createRateLimiter({ windowMs = 6e4, max = 120 } = {}) {
  const buckets = /* @__PURE__ */ new Map();
  return (req, res, next) => {
    const key = req.user?.uid || req.ip || "anon";
    const now = Date.now();
    let entry = buckets.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: "Too many requests. Please slow down and try again." });
    }
    next();
  };
}
function createAuthMiddleware({ auth: auth2, db: db2 }) {
  async function loadStaffRole(decoded) {
    const ref = db2.collection("staff_roles").doc(decoded.uid);
    const snap = await ref.get();
    if (snap.exists) {
      const data = snap.data();
      if (data?.active) return data;
    }
    const isVerified = Boolean(decoded.email_verified || decoded.emailVerified);
    const emailLower = (decoded.email || "").trim().toLowerCase();
    if (emailLower && OWNER_EMAILS.has(emailLower) && isVerified) {
      const ownerRecord = {
        uid: decoded.uid,
        email: emailLower,
        displayName: decoded.name || "Academy Owner",
        role: "SUPER_ADMIN",
        provinceIds: [],
        centerIds: [],
        subjectIds: [],
        linkedStudentUids: [],
        ratePerScriptLkr: 150,
        active: true,
        assignedBy: "system-bootstrap",
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await ref.set(ownerRecord, { merge: true });
      return ownerRecord;
    }
    return null;
  }
  async function requireAuth(req, res, next) {
    try {
      const header = req.headers.authorization || "";
      if (!header.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Please sign in to continue." });
      }
      const token = header.slice(7).trim();
      if (!token) {
        return res.status(401).json({ error: "Missing sign-in token." });
      }
      const decoded = await auth2.verifyIdToken(token);
      req.user = {
        uid: decoded.uid,
        email: (decoded.email || "").toLowerCase(),
        name: decoded.name || decoded.email || "User",
        picture: decoded.picture || "",
        emailVerified: Boolean(decoded.email_verified)
      };
      next();
    } catch {
      return res.status(401).json({ error: "Session expired or invalid. Please sign in again." });
    }
  }
  function requireStaff2(minRole = "HALL_INVIGILATOR") {
    return async (req, res, next) => {
      await requireAuth(req, res, async () => {
        try {
          const staff = await loadStaffRole(req.user);
          if (!staff || !STAFF_ROLE_SET.has(staff.role)) {
            return res.status(403).json({ error: "Staff access required for Meridian Ops." });
          }
          if ((ROLE_RANK2[staff.role] || 0) < (ROLE_RANK2[minRole] || 0)) {
            return res.status(403).json({ error: `Requires ${minRole} access or higher.` });
          }
          req.staff = staff;
          next();
        } catch (err) {
          console.error("Staff role check failed:", err);
          return res.status(500).json({ error: "Could not verify staff access." });
        }
      });
    };
  }
  return { requireAuth, requireStaff: requireStaff2, loadStaffRole };
}
async function writeAuditLog(db2, actor, action, targetPath, summary) {
  try {
    const id = `aud_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    await db2.collection("audit_logs").doc(id).set({
      id,
      actorUid: actor?.uid || "system",
      actorEmail: actor?.email || "system",
      action,
      targetPath,
      summary: String(summary || "").slice(0, 400),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (err) {
    console.error("Audit log write error:", err);
  }
}
async function getOrCreateSigningKeys(db2) {
  const ref = db2.collection("system_keys").doc("id_card_signing");
  const snap = await ref.get();
  if (snap.exists) {
    const data = snap.data();
    if (data?.privateKeyPem && data?.publicKeySpkiB64Url) {
      return data;
    }
  }
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
  const privateKeyPem = privateKey.export({ type: "pkcs8", format: "pem" });
  const publicKeyDer = publicKey.export({ type: "spki", format: "der" });
  const publicKeySpkiB64Url = Buffer.from(publicKeyDer).toString("base64url");
  const keyDoc = {
    algorithm: "Ed25519",
    privateKeyPem,
    publicKeySpkiB64Url,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await ref.set(keyDoc);
  return keyDoc;
}
function verifyStudentIdTokenServer(publicKeySpkiB64Url, token) {
  if (!token || typeof token !== "string") return { valid: false, reason: "Empty token" };
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "MRD1") return { valid: false, reason: "Invalid format" };
  try {
    const msg = Buffer.from(parts[1], "base64url");
    const sig = Buffer.from(parts[2], "base64url");
    const spkiDer = Buffer.from(publicKeySpkiB64Url, "base64url");
    const pubKey = crypto.createPublicKey({ key: spkiDer, format: "der", type: "spki" });
    const ok = crypto.verify(null, msg, pubKey, sig);
    if (!ok) return { valid: false, reason: "Signature mismatch" };
    return { valid: true, payload: JSON.parse(msg.toString("utf8")) };
  } catch (err) {
    return { valid: false, reason: err.message };
  }
}

// ../../packages/server-core/storageAdapter.mjs
import crypto2 from "node:crypto";
var CHUNK_SIZE_BYTES = 680 * 1024;
var MAX_STARTER_FILE_BYTES = 14 * 1024 * 1024;
function validateMagicBytes(buffer, allowedMimes = ["application/pdf", "image/png", "image/jpeg", "image/webp"]) {
  if (!buffer || buffer.length < 12) {
    return { valid: false, reason: "File is empty or corrupted" };
  }
  let detected = null;
  if (buffer[0] === 37 && buffer[1] === 80 && buffer[2] === 68 && buffer[3] === 70 && buffer[4] === 45) {
    detected = "application/pdf";
  } else if (buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71 && buffer[4] === 13 && buffer[5] === 10 && buffer[6] === 26 && buffer[7] === 10) {
    detected = "image/png";
  } else if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) {
    detected = "image/jpeg";
  } else if (buffer[0] === 82 && buffer[1] === 73 && buffer[2] === 70 && buffer[3] === 70 && buffer[8] === 87 && buffer[9] === 69 && buffer[10] === 66 && buffer[11] === 80) {
    detected = "image/webp";
  }
  if (!detected) {
    return { valid: false, reason: "Unsupported file header. Only PDF, PNG, JPEG, and WebP files are allowed." };
  }
  if (!allowedMimes.includes(detected)) {
    return { valid: false, reason: `File type ${detected} is not accepted for this upload.` };
  }
  return { valid: true, detectedMime: detected };
}
function createStorageAdapter(db2) {
  const driver = (process.env.STORAGE_DRIVER || "firestore").toLowerCase();
  return {
    driver,
    async saveFile({ buffer, fileName, ownerId, purpose, allowedMimes }) {
      if (!Buffer.isBuffer(buffer)) {
        buffer = Buffer.from(buffer);
      }
      if (buffer.length > MAX_STARTER_FILE_BYTES) {
        throw new Error(`File exceeds the ${Math.round(MAX_STARTER_FILE_BYTES / 1024 / 1024)} MB upload cap. Compress the PDF or enable GCS/R2 storage.`);
      }
      const check = validateMagicBytes(buffer, allowedMimes);
      if (!check.valid) {
        throw new Error(check.reason);
      }
      const sha256 = crypto2.createHash("sha256").update(buffer).digest("hex");
      const fileId = `fil_${Date.now()}_${crypto2.randomBytes(5).toString("hex")}`;
      const chunkCount = Math.ceil(buffer.length / CHUNK_SIZE_BYTES);
      const safeName = String(fileName || "upload").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
      await db2.collection("file_blobs").doc(fileId).set({
        id: fileId,
        ownerId,
        purpose: purpose || "general",
        fileName: safeName,
        mimeType: check.detectedMime,
        sizeBytes: buffer.length,
        sha256,
        chunkCount,
        driver: "firestore",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      for (let i = 0; i < chunkCount; i += 5) {
        const batch = db2.batch();
        for (let j = i; j < Math.min(chunkCount, i + 5); j++) {
          const slice = buffer.subarray(j * CHUNK_SIZE_BYTES, (j + 1) * CHUNK_SIZE_BYTES);
          const chunkRef = db2.collection("file_blobs").doc(fileId).collection("chunks").doc(String(j).padStart(4, "0"));
          batch.set(chunkRef, {
            index: j,
            dataBase64: slice.toString("base64")
          });
        }
        await batch.commit();
      }
      return {
        fileId,
        fileName: safeName,
        mimeType: check.detectedMime,
        sizeBytes: buffer.length,
        sha256
      };
    },
    async readFile(fileId) {
      const metaSnap = await db2.collection("file_blobs").doc(fileId).get();
      if (!metaSnap.exists) return null;
      const meta = metaSnap.data();
      const chunksSnap = await db2.collection("file_blobs").doc(fileId).collection("chunks").orderBy("index", "asc").get();
      const parts = [];
      chunksSnap.forEach((doc) => {
        const d = doc.data();
        if (d?.dataBase64) parts.push(Buffer.from(d.dataBase64, "base64"));
      });
      return {
        meta,
        buffer: Buffer.concat(parts)
      };
    }
  };
}

// ../../packages/server-core/pdfEngine.mjs
import { PDFDocument, rgb, degrees, StandardFonts } from "pdf-lib";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
var execFileAsync = promisify(execFile);
function safeAscii(str) {
  return String(str || "").replace(/[^\x20-\x7E]/g, " ");
}
async function generateSamplePaperPdf({ title, subjectName, batchYear }) {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595.28, 841.89]);
  page.drawRectangle({ x: 0, y: 760, width: 595.28, height: 81.89, color: rgb(0.05, 0.08, 0.16) });
  page.drawText("MERIDIAN ACADEMY \u2014 EXAMINATION PAPER", { x: 40, y: 805, size: 14, font: bold, color: rgb(1, 1, 1) });
  page.drawText(`${safeAscii(subjectName)} | Batch ${safeAscii(batchYear)} | ${safeAscii(title)}`, { x: 40, y: 782, size: 10, font: reg, color: rgb(0.46, 0.98, 0.57) });
  page.drawText("Instructions", { x: 40, y: 720, size: 12, font: bold, color: rgb(0.09, 0.12, 0.18) });
  page.drawText("1. Answer Part I (5-choice MCQs) directly inside your online exam window.", { x: 40, y: 698, size: 10, font: reg });
  page.drawText("2. Write Part II Structured & Essay answers clearly on A4 sheets.", { x: 40, y: 680, size: 10, font: reg });
  page.drawText("3. Scan as a single PDF and upload before the closing countdown reaches 00:00.", { x: 40, y: 662, size: 10, font: reg });
  page.drawLine({ start: { x: 40, y: 640 }, end: { x: 555, y: 640 }, thickness: 1, color: rgb(0.85, 0.87, 0.9) });
  page.drawText("Part II \u2014 Sample Structured & Essay Prompt", { x: 40, y: 612, size: 12, font: bold });
  page.drawText("Q1. (a) State Newton\u2019s second law of motion in terms of momentum. (10 marks)", { x: 40, y: 584, size: 10.5, font: reg });
  page.drawText("    (b) A 2.0 kg trolley accelerates uniformly from rest to 12 m/s in 4.0 s.", { x: 40, y: 562, size: 10.5, font: reg });
  page.drawText("        Calculate the net force acting on the trolley and distance covered. (15 marks)", { x: 40, y: 544, size: 10.5, font: reg });
  page.drawText("Q2. Draw a labelled diagram and explain your experimental method clearly. (25 marks)", { x: 40, y: 510, size: 10.5, font: reg });
  return Buffer.from(await doc.save());
}
async function generateInvoicePdf(invoice) {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595.28, 841.89]);
  page.drawRectangle({ x: 0, y: 745, width: 595.28, height: 96.89, color: rgb(0.06, 0.08, 0.14) });
  page.drawText("MERIDIAN ACADEMY", { x: 42, y: 800, size: 18, font: bold, color: rgb(1, 1, 1) });
  page.drawText(safeAscii(invoice.kind === "MARKER_PAYOUT" ? "MARKER PAYOUT STATEMENT" : "OFFICIAL FEE INVOICE / RECEIPT"), {
    x: 42,
    y: 778,
    size: 9.5,
    font: bold,
    color: rgb(0.46, 0.98, 0.57)
  });
  page.drawText(`#${safeAscii(invoice.invoiceNumber)}`, { x: 420, y: 800, size: 14, font: bold, color: rgb(1, 1, 1) });
  page.drawText(`Status: ${safeAscii(invoice.status)}`, { x: 420, y: 778, size: 10, font: reg, color: rgb(0.85, 0.88, 0.95) });
  page.drawText("Billed To / Payee", { x: 42, y: 706, size: 9, font: bold, color: rgb(0.45, 0.48, 0.55) });
  page.drawText(safeAscii(invoice.recipientName), { x: 42, y: 688, size: 13, font: bold });
  page.drawText(safeAscii(invoice.recipientEmail), { x: 42, y: 672, size: 10, font: reg, color: rgb(0.35, 0.38, 0.45) });
  if (invoice.recipientRef) {
    page.drawText(`Ref: ${safeAscii(invoice.recipientRef)}`, { x: 42, y: 656, size: 9.5, font: reg, color: rgb(0.35, 0.38, 0.45) });
  }
  page.drawText(`Due Date: ${safeAscii(invoice.dueDate)}`, { x: 410, y: 688, size: 10, font: bold });
  page.drawRectangle({ x: 42, y: 612, width: 511, height: 24, color: rgb(0.94, 0.95, 0.97) });
  page.drawText("DESCRIPTION", { x: 52, y: 620, size: 8.5, font: bold, color: rgb(0.3, 0.34, 0.4) });
  page.drawText("QTY", { x: 350, y: 620, size: 8.5, font: bold, color: rgb(0.3, 0.34, 0.4) });
  page.drawText("UNIT (LKR)", { x: 400, y: 620, size: 8.5, font: bold, color: rgb(0.3, 0.34, 0.4) });
  page.drawText("AMOUNT (LKR)", { x: 472, y: 620, size: 8.5, font: bold, color: rgb(0.3, 0.34, 0.4) });
  let y = 590;
  for (const item of invoice.lineItems || []) {
    const qty = Number(item.quantity || 0);
    const price = Number(item.unitPriceLkr || 0);
    page.drawText(safeAscii(item.description).slice(0, 48), { x: 52, y, size: 10, font: reg });
    page.drawText(String(qty), { x: 352, y, size: 10, font: reg });
    page.drawText(price.toLocaleString("en-US"), { x: 402, y, size: 10, font: reg });
    page.drawText((qty * price).toLocaleString("en-US"), { x: 474, y, size: 10, font: bold });
    y -= 24;
  }
  y -= 16;
  page.drawLine({ start: { x: 340, y }, end: { x: 553, y }, thickness: 1, color: rgb(0.85, 0.87, 0.9) });
  y -= 20;
  page.drawText("Subtotal:", { x: 375, y, size: 10, font: reg });
  page.drawText(`LKR ${Number(invoice.subtotalLkr || 0).toLocaleString("en-US")}`, { x: 465, y, size: 10, font: reg });
  y -= 18;
  page.drawText("Discount:", { x: 375, y, size: 10, font: reg });
  page.drawText(`- LKR ${Number(invoice.discountLkr || 0).toLocaleString("en-US")}`, { x: 465, y, size: 10, font: reg });
  y -= 24;
  page.drawRectangle({ x: 365, y: y - 8, width: 188, height: 28, color: rgb(0.06, 0.08, 0.14) });
  page.drawText("TOTAL DUE:", { x: 375, y: y + 2, size: 10, font: bold, color: rgb(1, 1, 1) });
  page.drawText(`LKR ${Number(invoice.totalLkr || 0).toLocaleString("en-US")}`, { x: 455, y: y + 2, size: 10.5, font: bold, color: rgb(0.46, 0.98, 0.57) });
  if (invoice.bankDetails) {
    page.drawText("Bank / Settlement Details:", { x: 42, y: 120, size: 9, font: bold });
    page.drawText(safeAscii(invoice.bankDetails).slice(0, 90), { x: 42, y: 104, size: 9, font: reg, color: rgb(0.3, 0.34, 0.4) });
  }
  page.drawText("Generated by Meridian Academy Finance & Payroll Desk", { x: 42, y: 40, size: 8, font: reg, color: rgb(0.5, 0.53, 0.6) });
  return Buffer.from(await doc.save());
}

// ../../packages/server-core/seedSandbox.mjs
var SANDBOX_TAG = "pilot_sandbox_v1";
async function seedPilotSandbox(db2, storage2, actor) {
  const now = /* @__PURE__ */ new Date();
  const inTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1e3).toISOString();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1e3).toISOString();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const pdfBytes = await generateSamplePaperPdf({
    title: "Pilot Model Paper 08 \u2014 Mechanics & Waves",
    subjectName: "Physics (G.C.E. A/L)",
    batchYear: "2027"
  });
  const masterPdf = await storage2.saveFile({
    buffer: pdfBytes,
    fileName: "physics-paper-08-master.pdf",
    ownerId: actor.uid,
    purpose: "paper_master",
    allowedMimes: ["application/pdf"]
  });
  const sampleScript = await storage2.saveFile({
    buffer: pdfBytes,
    fileName: "anon-script-sample.pdf",
    ownerId: actor.uid,
    purpose: "essay_script",
    allowedMimes: ["application/pdf"]
  });
  const courses = [
    {
      id: "sbx-course-phy-27",
      title: "2027 A/L Physics \u2014 Full Paper Class",
      titleSi: "2027 \u0D8B.\u0DB4\u0DD9\u0DC5 \u0DB7\u0DDE\u0DAD\u0DD2\u0D9A \u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0 \u2014 \u0DB4\u0DCA\u200D\u0DBB\u0DC1\u0DCA\u0DB1 \u0DB4\u0DAD\u0DCA\u200D\u0DBB \u0DB4\u0DB1\u0DCA\u0DAD\u0DD2\u0DBA",
      subjectId: "physics",
      curriculum: "SL_AL",
      batchYear: "2027",
      teacherName: "Dr. Rohan Perera",
      teacherRole: "Subject Lead \u2014 Physics",
      classType: "PAPER",
      deliveryMode: "HYBRID",
      monthlyFeeLkr: 2500,
      bundleFeeLkr: 1500,
      isFree: false,
      isPublic: true,
      published: true,
      summary: "Weekly Part I MCQ + Part II handwritten essay scripts marked by our panel with full Z-score and center rankings.",
      telegramHandle: "@MeridianPhysics27",
      sandboxTag: SANDBOX_TAG,
      updatedAt: now.toISOString()
    },
    {
      id: "sbx-course-cmt-27",
      title: "2027 A/L Combined Maths \u2014 Theory & Drills",
      titleSi: "2027 \u0DC3\u0D82\u0DBA\u0DD4\u0D9A\u0DCA\u0DAD \u0D9C\u0DAB\u0DD2\u0DAD\u0DBA \u2014 \u0DC3\u0DD2\u0DAF\u0DCA\u0DB0\u0DCF\u0DB1\u0DCA\u0DAD \u0DB4\u0DB1\u0DCA\u0DAD\u0DD2\u0DBA",
      subjectId: "combined-maths",
      curriculum: "SL_AL",
      batchYear: "2027",
      teacherName: "Prof. M. De Silva",
      teacherRole: "Subject Lead \u2014 Combined Maths",
      classType: "THEORY",
      deliveryMode: "HYBRID",
      monthlyFeeLkr: 3500,
      bundleFeeLkr: 2200,
      isFree: false,
      isPublic: true,
      published: true,
      summary: "Pure and Applied maths modules with timed drill papers and weekly discussion recordings.",
      telegramHandle: "@MeridianMaths27",
      sandboxTag: SANDBOX_TAG,
      updatedAt: now.toISOString()
    },
    {
      id: "sbx-course-bio-free",
      title: "2028 A/L Biology \u2014 Open Revision Module",
      titleSi: "2028 \u0DA2\u0DD3\u0DC0 \u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0 \u2014 \u0DB1\u0DDC\u0DB8\u0DD2\u0DBD\u0DDA \u0DB4\u0DD4\u0DB1\u0DBB\u0DD3\u0D9A\u0DCA\u0DC2\u0DAB",
      subjectId: "biology",
      curriculum: "SL_AL",
      batchYear: "2028",
      teacherName: "Dr. Nisansala Jayawardena",
      teacherRole: "Subject Lead \u2014 Biology",
      classType: "REVISION",
      deliveryMode: "ONLINE",
      monthlyFeeLkr: 0,
      bundleFeeLkr: 0,
      isFree: true,
      isPublic: true,
      published: true,
      summary: "Free foundational Cell Biology & Genetics revision sessions open to every registered student.",
      telegramHandle: "@MeridianBio28",
      sandboxTag: SANDBOX_TAG,
      updatedAt: now.toISOString()
    }
  ];
  const batch = db2.batch();
  for (const c of courses) batch.set(db2.collection("courses").doc(c.id), c);
  batch.set(db2.collection("papers").doc("sbx-paper-phy-08"), {
    id: "sbx-paper-phy-08",
    courseId: "sbx-course-phy-27",
    subjectId: "physics",
    title: "Physics Model Paper 08 \u2014 Mechanics & Waves",
    titleSi: "\u0DB7\u0DDE\u0DAD\u0DD2\u0D9A \u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0 \u0D86\u0DAF\u0DBB\u0DCA\u0DC1 \u0DB4\u0DCA\u200D\u0DBB\u0DC1\u0DCA\u0DB1 \u0DB4\u0DAD\u0DCA\u200D\u0DBB\u0DBA 08",
    mode: "COMBINED_SPLIT",
    status: "LIVE",
    isPublicPaper: false,
    isPublic: true,
    monthKey,
    batchYear: "2027",
    durationMinutes: 180,
    mcqCount: 5,
    mcqMaxMarks: 50,
    partTwoMaxMarks: 50,
    markerRateLkr: 150,
    opensAt: oneHourAgo,
    closesAt: inTwoHours,
    sessions: [
      { id: "s1", label: "MCQ Session 1", opensAt: oneHourAgo, closesAt: inTwoHours },
      { id: "s2", label: "Part II Essay Upload", opensAt: oneHourAgo, closesAt: inTwoHours }
    ],
    rubric: [
      { id: "r1", label: "Q1 (a) Law & Definitions", maxMarks: 10, criteria: "Clear statement in terms of rate of change of momentum." },
      { id: "r2", label: "Q1 (b) Calculations & Units", maxMarks: 15, criteria: "F = ma = 6 N; s = 24 m with correct SI units." },
      { id: "r3", label: "Q2 Diagram & Method", maxMarks: 25, criteria: "Labelled diagram and coherent error reduction steps." }
    ],
    mcqQuestions: [
      { id: "q1", number: 1, subjectId: "physics", prompt: "Uniform acceleration of 2 m s^-2 from rest for 5 s covers:", options: ["10 m", "15 m", "20 m", "25 m", "50 m"] },
      { id: "q2", number: 2, subjectId: "physics", prompt: "6 ohm and 3 ohm in parallel across 6 V draws:", options: ["1 A", "2 A", "3 A", "4 A", "6 A"] },
      { id: "q3", number: 3, subjectId: "physics", prompt: "SI unit of impulse is equivalent to:", options: ["N m", "kg m s^-1", "J s^-1", "kg m s^-2", "Pa"] },
      { id: "q4", number: 4, subjectId: "physics", prompt: "Speed of sound in dry air at room temperature is near:", options: ["140 m/s", "240 m/s", "340 m/s", "540 m/s", "1480 m/s"] },
      { id: "q5", number: 5, subjectId: "physics", prompt: "A convex lens forms a real inverted image same size at:", options: ["f", "1.5f", "2f", "3f", "infinity"] }
    ],
    masterPdfFileId: masterPdf.fileId,
    masterPdfSiFileId: masterPdf.fileId,
    createdBy: actor.uid,
    sandboxTag: SANDBOX_TAG,
    updatedAt: now.toISOString()
  });
  batch.set(db2.collection("paper_answer_keys").doc("sbx-paper-phy-08"), {
    paperId: "sbx-paper-phy-08",
    answers: { q1: 3, q2: 2, q3: 1, q4: 2, q5: 2 },
    sandboxTag: SANDBOX_TAG,
    updatedAt: now.toISOString()
  });
  batch.set(db2.collection("papers").doc("sbx-paper-public-1"), {
    id: "sbx-paper-public-1",
    courseId: "sbx-course-bio-free",
    subjectId: "physics",
    title: "All-Island Open Warmup MCQ 01",
    titleSi: "\u0DC3\u0DB8\u0DC3\u0DCA\u0DAD \u0DBD\u0D82\u0D9A\u0DCF \u0DC0\u0DD2\u0DC0\u0DD8\u0DAD MCQ 01",
    mode: "NORMAL",
    status: "LIVE",
    isPublicPaper: true,
    isPublic: true,
    monthKey,
    batchYear: "2027",
    durationMinutes: 30,
    mcqCount: 5,
    mcqMaxMarks: 100,
    partTwoMaxMarks: 0,
    markerRateLkr: 0,
    opensAt: oneHourAgo,
    closesAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1e3).toISOString(),
    sessions: [{ id: "pub1", label: "Open Window", opensAt: oneHourAgo, closesAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1e3).toISOString() }],
    rubric: [],
    mcqQuestions: [
      { id: "p1", number: 1, subjectId: "physics", prompt: "Dimensional formula for force is:", options: ["MLT^-1", "MLT^-2", "ML^2T^-2", "M^-1LT^-2", "LT^-2"] },
      { id: "p2", number: 2, subjectId: "physics", prompt: "Work done is zero when angle between force and displacement is:", options: ["0 deg", "45 deg", "60 deg", "90 deg", "180 deg"] },
      { id: "p3", number: 3, subjectId: "physics", prompt: "Light bends toward the normal when passing from:", options: ["Glass to air", "Water to air", "Air to glass", "Diamond to water", "Glass to water"] },
      { id: "p4", number: 4, subjectId: "physics", prompt: "Which quantity is a scalar?", options: ["Velocity", "Impulse", "Torque", "Electric potential", "Momentum"] },
      { id: "p5", number: 5, subjectId: "physics", prompt: "Frequency of a wave with period 0.02 s is:", options: ["2 Hz", "5 Hz", "20 Hz", "50 Hz", "200 Hz"] }
    ],
    createdBy: actor.uid,
    sandboxTag: SANDBOX_TAG,
    updatedAt: now.toISOString()
  });
  batch.set(db2.collection("paper_answer_keys").doc("sbx-paper-public-1"), {
    paperId: "sbx-paper-public-1",
    answers: { p1: 1, p2: 3, p3: 2, p4: 3, p5: 3 },
    sandboxTag: SANDBOX_TAG,
    updatedAt: now.toISOString()
  });
  const sampleSubs = [
    { id: "sbx-sub-1", blindCode: "ANON-1041", districtId: "colombo", centerId: "c001", mcqScore: 42 },
    { id: "sbx-sub-2", blindCode: "ANON-1042", districtId: "kandy", centerId: "c003", mcqScore: 38 },
    { id: "sbx-sub-3", blindCode: "ANON-1043", districtId: "galle", centerId: "c006", mcqScore: 46 },
    { id: "sbx-sub-4", blindCode: "ANON-1044", districtId: "kurunegala", centerId: "c002", mcqScore: 34 }
  ];
  for (const s of sampleSubs) {
    batch.set(db2.collection("submissions").doc(s.id), {
      id: s.id,
      paperId: "sbx-paper-phy-08",
      paperTitle: "Physics Model Paper 08 \u2014 Mechanics & Waves",
      subjectId: "physics",
      ownerId: `pilot-student-${s.blindCode}`,
      studentId: `MRD-27-PHY-${s.blindCode.slice(-4)}`,
      blindCode: s.blindCode,
      districtId: s.districtId,
      centerId: s.centerId,
      batchYear: "2027",
      mcqAnswers: { q1: 3, q2: 2 },
      partTwoPdfFileId: sampleScript.fileId,
      status: "SUBMITTED",
      claimStatus: "UNASSIGNED",
      mcqScore: s.mcqScore,
      released: false,
      sandboxTag: SANDBOX_TAG,
      submittedAt: now.toISOString()
    });
  }
  const cards = [
    { id: "sbx-b1", title: "Print Paper 09 \u2014 Southern halls", column: "TO_DO", category: "PAPER", priority: "HIGH", assigneeName: "Galle Head", dueDate: "2026-12-26", tags: ["Print", "Galle"], order: 1 },
    { id: "sbx-b2", title: "Grade Paper 08 Part II scripts", column: "IN_PROGRESS", category: "MARKING", priority: "URGENT", assigneeName: "Physics Panel", dueDate: "2026-12-24", tags: ["4 Scripts", "LKR 150"], order: 1 },
    { id: "sbx-b3", title: "Review pending NIC cards", column: "IN_REVIEW", category: "NIC", priority: "MEDIUM", assigneeName: "Ops Desk", dueDate: "2026-12-23", tags: ["Verification"], order: 1 },
    { id: "sbx-b4", title: "Dispatch Speed Post pack \u2014 Kandy", column: "DONE", category: "TUTE", priority: "LOW", assigneeName: "Logistics", dueDate: "2026-12-22", tags: ["Dispatched"], order: 1 }
  ];
  for (const card of cards) {
    batch.set(db2.collection("board_cards").doc(card.id), { ...card, sandboxTag: SANDBOX_TAG, updatedAt: now.toISOString() });
  }
  const events = [
    { id: "sbx-e1", title: "2027 Physics Paper 08 \u2014 Live Window", category: "PAPER", startsAt: oneHourAgo, endsAt: inTwoHours, batchYear: "2027", subjectId: "physics", centerId: "c001", scope: "public", isPublic: true },
    { id: "sbx-e2", title: "Combined Maths Discussion (Online)", category: "CLASS", startsAt: new Date(now.getTime() + 4 * 60 * 60 * 1e3).toISOString(), endsAt: new Date(now.getTime() + 6 * 60 * 60 * 1e3).toISOString(), batchYear: "2027", subjectId: "combined-maths", centerId: "c046", scope: "public", isPublic: true },
    { id: "sbx-e3", title: "Marker QA Calibration Call", category: "OPS", startsAt: new Date(now.getTime() + 24 * 60 * 60 * 1e3).toISOString(), endsAt: new Date(now.getTime() + 25 * 60 * 60 * 1e3).toISOString(), scope: "shared", isPublic: false }
  ];
  for (const ev of events) {
    batch.set(db2.collection("calendar_events").doc(ev.id), { ...ev, sandboxTag: SANDBOX_TAG });
  }
  batch.set(db2.collection("invoices").doc("sbx-inv-1"), {
    id: "sbx-inv-1",
    invoiceNumber: "INV-2026-0108",
    kind: "STUDENT_FEE",
    recipientName: "Pilot Student \u2014 Colombo",
    recipientEmail: "pilot@example.lk",
    recipientRef: "MRD-27-PHY-1041",
    lineItems: [
      { id: "li1", description: "2027 A/L Physics Paper Class (Dec)", quantity: 1, unitPriceLkr: 2500 },
      { id: "li2", description: "Speed Post Printed Pack", quantity: 1, unitPriceLkr: 300 }
    ],
    subtotalLkr: 2800,
    discountLkr: 300,
    totalLkr: 2500,
    status: "PAID",
    dueDate: "2026-12-31",
    bankDetails: "Bank of Ceylon \xB7 Nugegoda Branch \xB7 Acc 0084920112",
    sandboxTag: SANDBOX_TAG,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  });
  batch.set(db2.collection("payment_slips").doc("sbx-slip-1"), {
    id: "sbx-slip-1",
    ownerId: "pilot-student-ANON-1041",
    studentId: "MRD-27-PHY-1041",
    studentName: "Kavinda Perera (Pilot)",
    courseId: "sbx-course-phy-27",
    courseTitle: "2027 A/L Physics \u2014 Full Paper Class",
    monthKey,
    amountLkr: 2500,
    bankName: "People's Bank",
    branch: "Nugegoda",
    reference: "MRD-27-PHY-1041",
    status: "PENDING",
    sandboxTag: SANDBOX_TAG,
    createdAt: now.toISOString()
  });
  await batch.commit();
  return { seeded: true, tag: SANDBOX_TAG, scripts: sampleSubs.length, courses: courses.length };
}
async function wipePilotSandbox(db2) {
  const collections = [
    "courses",
    "papers",
    "paper_answer_keys",
    "submissions",
    "marker_payout_ledger",
    "board_cards",
    "calendar_events",
    "invoices",
    "payment_slips"
  ];
  let deleted = 0;
  for (const col of collections) {
    const snap = await db2.collection(col).where("sandboxTag", "==", SANDBOX_TAG).get();
    if (!snap.empty) {
      const batch = db2.batch();
      snap.forEach((doc) => {
        batch.delete(doc.ref);
        deleted += 1;
      });
      await batch.commit();
    }
  }
  return { wiped: true, deleted };
}

// server-src/index.mjs
var __dirname = path.dirname(fileURLToPath(import.meta.url));
var rootDir = path.resolve(__dirname, ".");
var firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(rootDir, "firebase-applet-config.json"), "utf8")
);
var { auth, db } = initFirebaseAdmin(firebaseConfig);
var { requireStaff } = createAuthMiddleware({ auth, db });
var storage = createStorageAdapter(db);
var upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 14 * 1024 * 1024 } });
var app = express();
app.set("trust proxy", 1);
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://apis.google.com", "https://*.firebaseapp.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https://*.googleusercontent.com"],
        connectSrc: ["'self'", "https://*.googleapis.com", "https://*.firebaseio.com", "https://identitytoolkit.googleapis.com", "https://securetoken.googleapis.com"],
        frameSrc: ["'self'", "blob:", "https://*.firebaseapp.com", "https://accounts.google.com"]
      }
    }
  })
);
app.use(compression());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use("/api", createRateLimiter({ windowMs: 6e4, max: 200 }));
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "meridian-ops", storageDriver: storage.driver, time: (/* @__PURE__ */ new Date()).toISOString() });
});
app.get("/api/ops/session", requireStaff("HALL_INVIGILATOR"), async (req, res) => {
  const keys = await getOrCreateSigningKeys(db);
  res.json({
    user: req.user,
    staff: req.staff,
    publicKeySpkiB64Url: keys.publicKeySpkiB64Url,
    studentAppUrl: process.env.STUDENT_APP_URL || "",
    catalog: {
      provinces: PROVINCES,
      districts: DISTRICTS,
      curricula: CURRICULA,
      subjects: SUBJECTS,
      internationalHubs: INTERNATIONAL_HUBS
    }
  });
});
app.get("/api/ops/overview", requireStaff("HALL_INVIGILATOR"), async (_req, res) => {
  try {
    const [usersSnap, papersSnap, subsSnap, slipsSnap, payoutSnap, scansSnap, centersSnap] = await Promise.all([
      db.collection("users").limit(200).get(),
      db.collection("papers").limit(50).get(),
      db.collection("submissions").limit(500).get(),
      db.collection("payment_slips").limit(100).get(),
      db.collection("marker_payout_ledger").limit(500).get(),
      db.collection("attendance_scans").limit(200).get(),
      db.collection("centers").limit(100).get()
    ]);
    const subs = subsSnap.docs.map((d) => d.data());
    const slips = slipsSnap.docs.map((d) => d.data());
    const payouts = payoutSnap.docs.map((d) => d.data());
    const users = usersSnap.docs.map((d) => d.data());
    const centers = centersSnap.empty ? EXAM_CENTERS : centersSnap.docs.map((d) => d.data());
    const markedCount = subs.filter((s) => ["MARKED", "QA_VERIFIED", "RELEASED"].includes(s.status)).length;
    const slipsCleared = slips.filter((s) => s.status === "APPROVED").length;
    const districtCounts = {};
    for (const u of users) {
      if (u.districtId) districtCounts[u.districtId] = (districtCounts[u.districtId] || 0) + 1;
    }
    for (const c of centers) {
      districtCounts[c.districtId] = districtCounts[c.districtId] || 0;
    }
    const payoutTotals = calculateMarkerPayoutTotal(payouts);
    res.json({
      kpis: {
        totalStudents: users.length,
        activePapers: papersSnap.size,
        scriptsTotal: subs.length,
        scriptsMarked: markedCount,
        markedPct: subs.length > 0 ? Math.round(markedCount / subs.length * 1e3) / 10 : 0,
        slipsPending: slips.filter((s) => s.status === "PENDING").length,
        slipsCleared,
        slipsClearedPct: slips.length > 0 ? Math.round(slipsCleared / slips.length * 1e3) / 10 : 0,
        scansCount: scansSnap.size,
        pendingPayoutLkr: payoutTotals.pendingQaLkr + payoutTotals.approvedLkr,
        paidPayoutLkr: payoutTotals.paidLkr,
        activeCenters: centers.length,
        pendingNic: users.filter((u) => u.verificationStatus === "PENDING").length
      },
      districtCounts,
      centers,
      recentScans: scansSnap.docs.map((d) => d.data()).slice(0, 12)
    });
  } catch (err) {
    console.error("overview error:", err);
    res.status(500).json({ error: "Could not load overview metrics." });
  }
});
app.get("/api/ops/files/:fileId", requireStaff("HALL_INVIGILATOR"), async (req, res) => {
  try {
    const file = await storage.readFile(req.params.fileId);
    if (!file) return res.status(404).json({ error: "File not found." });
    res.setHeader("Content-Type", file.meta.mimeType || "application/octet-stream");
    res.setHeader("Content-Disposition", `inline; filename="${file.meta.fileName || "document"}"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(file.buffer);
  } catch {
    res.status(500).json({ error: "Could not stream file." });
  }
});
app.get("/api/ops/papers", requireStaff("MARKING_PANELIST"), async (_req, res) => {
  const snap = await db.collection("papers").limit(100).get();
  res.json({ papers: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/papers", requireStaff("SUBJECT_LEAD"), async (req, res) => {
  try {
    const body = req.body || {};
    const id = body.id ? String(body.id).replace(/[^a-zA-Z0-9_-]/g, "") : `pap_${Date.now()}`;
    let masterPdfFileId = body.masterPdfFileId;
    if (!masterPdfFileId && body.generateSamplePdf !== false) {
      const pdfBytes = await generateSamplePaperPdf({
        title: body.title || "Meridian Paper",
        subjectName: body.subjectId || "Physics",
        batchYear: body.batchYear || "2027"
      });
      const saved = await storage.saveFile({
        buffer: pdfBytes,
        fileName: `${id}-master.pdf`,
        ownerId: req.user.uid,
        purpose: "paper_master",
        allowedMimes: ["application/pdf"]
      });
      masterPdfFileId = saved.fileId;
    }
    const status = String(body.status || "DRAFT");
    const paper = {
      id,
      courseId: String(body.courseId || "general"),
      subjectId: String(body.subjectId || "physics"),
      title: String(body.title || "Untitled Exam Paper").slice(0, 160),
      titleSi: String(body.titleSi || "").slice(0, 160),
      mode: ["NORMAL", "SPLIT", "ALT_SESSION", "COMBINED_SPLIT"].includes(body.mode) ? body.mode : "NORMAL",
      status,
      isPublicPaper: Boolean(body.isPublicPaper),
      isPublic: Boolean(body.isPublicPaper) && status !== "DRAFT",
      monthKey: String(body.monthKey || (/* @__PURE__ */ new Date()).toISOString().slice(0, 7)),
      batchYear: String(body.batchYear || "2027"),
      durationMinutes: Number(body.durationMinutes || 180),
      mcqCount: Number(body.mcqCount || 50),
      mcqMaxMarks: Number(body.mcqMaxMarks || 50),
      partTwoMaxMarks: Number(body.partTwoMaxMarks || 50),
      markerRateLkr: Number(body.markerRateLkr || 150),
      opensAt: body.opensAt || (/* @__PURE__ */ new Date()).toISOString(),
      closesAt: body.closesAt || new Date(Date.now() + 3 * 36e5).toISOString(),
      sessions: Array.isArray(body.sessions) ? body.sessions : [],
      rubric: Array.isArray(body.rubric) ? body.rubric : [
        { id: "r1", label: "Structured Part A", maxMarks: 25, criteria: "Method, equations, and units." },
        { id: "r2", label: "Essay Part B", maxMarks: 25, criteria: "Complete reasoning and final answer." }
      ],
      mcqQuestions: Array.isArray(body.mcqQuestions) ? body.mcqQuestions.map(({ correctIndex: _ci, explanation: _ex, ...q }) => q) : [],
      masterPdfFileId,
      masterPdfSiFileId: masterPdfFileId,
      createdBy: req.user.uid,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await db.collection("papers").doc(id).set(paper, { merge: true });
    if (body.answerKeys && typeof body.answerKeys === "object") {
      await db.collection("paper_answer_keys").doc(id).set({
        paperId: id,
        answers: body.answerKeys,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    await writeAuditLog(db, req.user, "PAPER_UPSERT", `papers/${id}`, `Saved ${paper.title}`);
    res.json({ ok: true, paper });
  } catch (err) {
    console.error("create paper error:", err);
    res.status(500).json({ error: "Could not save paper." });
  }
});
app.post("/api/ops/papers/:id/pdf", requireStaff("SUBJECT_LEAD"), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Select a PDF file." });
    const saved = await storage.saveFile({
      buffer: req.file.buffer,
      fileName: req.file.originalname,
      ownerId: req.user.uid,
      purpose: "paper_master",
      allowedMimes: ["application/pdf"]
    });
    const field = req.body?.medium === "si" ? "masterPdfSiFileId" : "masterPdfFileId";
    await db.collection("papers").doc(req.params.id).set({ [field]: saved.fileId, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
    res.json({ ok: true, file: saved });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/ops/papers/:id/release", requireStaff("SUBJECT_LEAD"), async (req, res) => {
  if (req.headers["x-confirm-hold"] !== "true") {
    return res.status(400).json({ error: "Hold-to-confirm safety check required before releasing marks." });
  }
  try {
    const paperRef = db.collection("papers").doc(req.params.id);
    const pSnap = await paperRef.get();
    if (!pSnap.exists) return res.status(404).json({ error: "Paper not found." });
    const paper = pSnap.data();
    const subsSnap = await db.collection("submissions").where("paperId", "==", paper.id).get();
    const subs = subsSnap.docs.map((d) => d.data());
    if (subs.length === 0) return res.status(400).json({ error: "No submissions to release yet." });
    const maxTotal = Number(paper.mcqMaxMarks || 50) + Number(paper.partTwoMaxMarks || 50);
    const ranked = computePaperReleaseStandings(subs, maxTotal);
    const batch = db.batch();
    for (const s of ranked) {
      batch.set(db.collection("submissions").doc(s.id), s, { merge: true });
    }
    batch.set(paperRef, { status: "RELEASED", releasedAt: (/* @__PURE__ */ new Date()).toISOString(), updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
    await batch.commit();
    for (const s of ranked) {
      if (s.ownerId && !String(s.ownerId).startsWith("pilot-student-") && s.rewardEarned) {
        const uRef = db.collection("users").doc(s.ownerId);
        await db.runTransaction(async (tx) => {
          const uSnap = await tx.get(uRef);
          if (uSnap.exists) {
            tx.update(uRef, { rewardPoints: Number(uSnap.data()?.rewardPoints || 0) + Number(s.rewardEarned) });
          }
        }).catch(() => {
        });
      }
    }
    await writeAuditLog(db, req.user, "PAPER_RELEASE", `papers/${paper.id}`, `Released marks & ranks for ${ranked.length} submissions`);
    res.json({ ok: true, releasedCount: ranked.length });
  } catch (err) {
    console.error("release error:", err);
    res.status(500).json({ error: "Could not release marks." });
  }
});
app.get("/api/ops/marking/queue", requireStaff("MARKING_PANELIST"), async (req, res) => {
  try {
    const paperId = req.query.paperId ? String(req.query.paperId) : null;
    const snap = paperId ? await db.collection("submissions").where("paperId", "==", paperId).limit(200).get() : await db.collection("submissions").limit(200).get();
    const queue = snap.docs.map((d) => {
      const s = d.data();
      const isSenior = ["SUPER_ADMIN", "ACADEMY_DIRECTOR", "SUBJECT_LEAD"].includes(req.staff.role);
      return {
        ...s,
        ownerId: isSenior ? s.ownerId : void 0,
        studentId: isSenior ? s.studentId : s.blindCode
      };
    });
    res.json({ queue });
  } catch (err) {
    console.error("queue error:", err);
    res.status(500).json({ error: "Could not load marking queue." });
  }
});
app.post("/api/ops/marking/claim-next", requireStaff("MARKING_PANELIST"), async (req, res) => {
  try {
    const paperId = req.body?.paperId ? String(req.body.paperId) : null;
    const baseQuery = paperId ? db.collection("submissions").where("paperId", "==", paperId).limit(100) : db.collection("submissions").limit(100);
    const claimed = await db.runTransaction(async (tx) => {
      const snap = await tx.get(baseQuery);
      const nowMs = Date.now();
      let candidate = null;
      for (const doc of snap.docs) {
        const s = doc.data();
        if (s.status === "MARKED" || s.status === "QA_VERIFIED" || s.status === "RELEASED") continue;
        const leaseExpired = s.claimStatus === "CLAIMED" && s.leaseExpiresAt && new Date(s.leaseExpiresAt).getTime() < nowMs;
        const alreadyMine = s.claimStatus === "CLAIMED" && s.claimedBy === req.user.uid;
        if (s.claimStatus === "UNASSIGNED" || leaseExpired || alreadyMine) {
          candidate = { ref: doc.ref, data: s };
          break;
        }
      }
      if (!candidate) return null;
      const leaseExpiresAt = new Date(nowMs + 45 * 6e4).toISOString();
      const patch = {
        status: "MARKING",
        claimStatus: "CLAIMED",
        claimedBy: req.user.uid,
        claimedByEmail: req.user.email,
        leaseExpiresAt
      };
      tx.update(candidate.ref, patch);
      return { ...candidate.data, ...patch };
    });
    if (!claimed) {
      return res.status(404).json({ error: "All scripts are currently claimed or marked." });
    }
    const paperSnap = await db.collection("papers").doc(claimed.paperId).get();
    res.json({
      ok: true,
      submission: { ...claimed, ownerId: void 0, studentId: claimed.blindCode },
      paper: paperSnap.exists ? { id: paperSnap.data().id, title: paperSnap.data().title, rubric: paperSnap.data().rubric, markerRateLkr: paperSnap.data().markerRateLkr } : null
    });
  } catch (err) {
    console.error("claim-next error:", err);
    res.status(500).json({ error: "Could not claim next script." });
  }
});
app.post("/api/ops/marking/:submissionId/grade", requireStaff("MARKING_PANELIST"), async (req, res) => {
  try {
    const { rubricScores, partTwoScore, markerFeedback } = req.body || {};
    const subRef = db.collection("submissions").doc(req.params.submissionId);
    const out = await db.runTransaction(async (tx) => {
      const snap = await tx.get(subRef);
      if (!snap.exists) throw new Error("Submission not found.");
      const s = snap.data();
      const isLead = ["SUPER_ADMIN", "ACADEMY_DIRECTOR", "SUBJECT_LEAD"].includes(req.staff.role);
      if (s.claimedBy !== req.user.uid && !isLead) {
        throw new Error("This script is locked by another marker. Claim a different script.");
      }
      const pSnap = await tx.get(db.collection("papers").doc(s.paperId));
      const rateLkr = Number(pSnap.data()?.markerRateLkr || req.staff.ratePerScriptLkr || 150);
      let scoreNum = Number(partTwoScore);
      if (rubricScores && typeof rubricScores === "object" && Number.isNaN(scoreNum)) {
        scoreNum = Object.values(rubricScores).reduce((acc, v) => acc + Number(v || 0), 0);
      }
      scoreNum = Math.max(0, Number.isFinite(scoreNum) ? scoreNum : 0);
      const now = (/* @__PURE__ */ new Date()).toISOString();
      tx.update(subRef, {
        rubricScores: rubricScores || {},
        partTwoScore: scoreNum,
        markerFeedback: String(markerFeedback || "").slice(0, 2e3),
        status: "MARKED",
        claimStatus: "COMPLETED",
        markedAt: now
      });
      const ledgerId = `pay_${s.id}_${req.user.uid.slice(0, 6)}`;
      tx.set(db.collection("marker_payout_ledger").doc(ledgerId), {
        id: ledgerId,
        paperId: s.paperId,
        paperTitle: pSnap.data()?.title || s.paperId,
        submissionId: s.id,
        blindCode: s.blindCode,
        markerUid: req.user.uid,
        markerEmail: req.user.email,
        rateLkr,
        status: "PENDING_QA",
        markedAt: now
      });
      return { submissionId: s.id, ledgerId, rateLkr, partTwoScore: scoreNum };
    });
    await writeAuditLog(db, req.user, "SCRIPT_MARKED", `submissions/${out.submissionId}`, `Marked ${out.submissionId} (LKR ${out.rateLkr} accrued)`);
    res.json({ ok: true, ...out });
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not save marks." });
  }
});
app.post("/api/ops/marking/:submissionId/release-lock", requireStaff("MARKING_PANELIST"), async (req, res) => {
  const ref = db.collection("submissions").doc(req.params.submissionId);
  const snap = await ref.get();
  if (!snap.exists) return res.status(404).json({ error: "Not found." });
  const isLead = ["SUPER_ADMIN", "ACADEMY_DIRECTOR", "SUBJECT_LEAD"].includes(req.staff.role);
  if (snap.data()?.claimedBy !== req.user.uid && !isLead) return res.status(403).json({ error: "Not locked by you." });
  await ref.update({ claimStatus: "UNASSIGNED", claimedBy: null, leaseExpiresAt: null, status: "SUBMITTED" });
  res.json({ ok: true });
});
app.get("/api/ops/payroll", requireStaff("MARKING_PANELIST"), async (req, res) => {
  const isFinance = ["SUPER_ADMIN", "ACADEMY_DIRECTOR", "SUBJECT_LEAD"].includes(req.staff.role);
  const snap = isFinance ? await db.collection("marker_payout_ledger").limit(500).get() : await db.collection("marker_payout_ledger").where("markerUid", "==", req.user.uid).limit(200).get();
  const entries = snap.docs.map((d) => d.data());
  res.json({ entries, totals: calculateMarkerPayoutTotal(entries) });
});
app.post("/api/ops/payroll/approve", requireStaff("ACADEMY_DIRECTOR"), async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const batch = db.batch();
  ids.forEach((id) => batch.set(db.collection("marker_payout_ledger").doc(String(id)), { status: "APPROVED" }, { merge: true }));
  await batch.commit();
  await writeAuditLog(db, req.user, "PAYROLL_APPROVE", "marker_payout_ledger", `Approved ${ids.length} marker entries`);
  res.json({ ok: true });
});
app.post("/api/ops/payroll/settle", requireStaff("SUPER_ADMIN"), async (req, res) => {
  if (req.headers["x-confirm-hold"] !== "true") {
    return res.status(400).json({ error: "Hold-to-confirm required before settling payouts." });
  }
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const batch = db.batch();
  ids.forEach((id) => batch.set(db.collection("marker_payout_ledger").doc(String(id)), { status: "PAID", settledAt: now, settledBy: req.user.email }, { merge: true }));
  await batch.commit();
  await writeAuditLog(db, req.user, "PAYROLL_SETTLE", "marker_payout_ledger", `Settled ${ids.length} payouts`);
  res.json({ ok: true });
});
app.get("/api/ops/payroll/export.csv", requireStaff("ACADEMY_DIRECTOR"), async (_req, res) => {
  const snap = await db.collection("marker_payout_ledger").limit(1e3).get();
  const csv = buildSafeCsv(
    ["LedgerID", "MarkerEmail", "Paper", "BlindCode", "RateLKR", "Status", "MarkedAt"],
    snap.docs.map((d) => {
      const e = d.data();
      return [e.id, e.markerEmail, e.paperTitle, e.blindCode, e.rateLkr, e.status, e.markedAt];
    })
  );
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="meridian-marker-payroll.csv"');
  res.send(csv);
});
app.get("/api/ops/scanner/sync", requireStaff("HALL_INVIGILATOR"), async (_req, res) => {
  const [keys, usersSnap, enrollSnap] = await Promise.all([
    getOrCreateSigningKeys(db),
    db.collection("users").limit(300).get(),
    db.collection("enrollments").where("status", "==", "PAID").limit(500).get()
  ]);
  const paidSet = new Set(enrollSnap.docs.map((d) => d.data().ownerId));
  const roster = usersSnap.docs.map((d) => {
    const u = d.data();
    return {
      uid: u.uid,
      studentId: u.studentId,
      displayName: u.displayName,
      batchYear: u.batchYear,
      centerId: u.centerId,
      verificationStatus: u.verificationStatus,
      accountStatus: u.accountStatus,
      hasPaidActive: paidSet.has(u.uid)
    };
  });
  res.json({ publicKeySpkiB64Url: keys.publicKeySpkiB64Url, roster, syncedAt: (/* @__PURE__ */ new Date()).toISOString() });
});
app.post("/api/ops/scanner/sync-scans", requireStaff("HALL_INVIGILATOR"), async (req, res) => {
  const scans = Array.isArray(req.body?.scans) ? req.body.scans : [];
  const keys = await getOrCreateSigningKeys(db);
  const results = [];
  for (const scan of scans.slice(0, 100)) {
    const verified = scan.token ? verifyStudentIdTokenServer(keys.publicKeySpkiB64Url, scan.token) : { valid: false };
    const id = scan.id ? String(scan.id).slice(0, 80) : `scn_${Date.now()}_${crypto3.randomBytes(3).toString("hex")}`;
    const record = {
      id,
      studentUid: verified.payload?.uid || scan.studentUid || "",
      studentId: verified.payload?.sid || String(scan.studentId || "UNKNOWN"),
      centerId: String(scan.centerId || "c001"),
      paperId: String(scan.paperId || ""),
      scriptBarcode: String(scan.scriptBarcode || ""),
      scannedBy: req.user.uid,
      result: verified.valid ? scan.result || "VERIFIED_PAID" : "INVALID_SIG",
      scannedAt: scan.scannedAt || (/* @__PURE__ */ new Date()).toISOString()
    };
    await db.collection("attendance_scans").doc(id).set(record, { merge: true });
    results.push(record);
  }
  res.json({ ok: true, results });
});
app.get("/api/ops/courses", requireStaff("MARKING_PANELIST"), async (_req, res) => {
  const snap = await db.collection("courses").limit(100).get();
  res.json({ courses: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/courses", requireStaff("SUBJECT_LEAD"), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id).replace(/[^a-zA-Z0-9_-]/g, "") : `crs_${Date.now()}`;
  const course = {
    id,
    title: String(b.title || "Untitled Course").slice(0, 160),
    titleSi: String(b.titleSi || "").slice(0, 160),
    subjectId: String(b.subjectId || "physics"),
    curriculum: String(b.curriculum || "SL_AL"),
    batchYear: String(b.batchYear || "2027"),
    teacherName: String(b.teacherName || "").slice(0, 120),
    teacherRole: String(b.teacherRole || "").slice(0, 120),
    classType: String(b.classType || "THEORY"),
    deliveryMode: String(b.deliveryMode || "HYBRID"),
    monthlyFeeLkr: Number(b.monthlyFeeLkr || 0),
    bundleFeeLkr: Number(b.bundleFeeLkr || 0),
    isFree: Boolean(b.isFree),
    summary: String(b.summary || "").slice(0, 1e3),
    telegramHandle: String(b.telegramHandle || "").slice(0, 80),
    lessons: Array.isArray(b.lessons) ? b.lessons : [],
    published: Boolean(b.published),
    isPublic: Boolean(b.isPublic),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await db.collection("courses").doc(id).set(course, { merge: true });
  await writeAuditLog(db, req.user, "COURSE_UPSERT", `courses/${id}`, course.title || id);
  res.json({ ok: true, course });
});
app.get("/api/ops/centers", requireStaff("HALL_INVIGILATOR"), async (_req, res) => {
  const snap = await db.collection("centers").limit(100).get();
  res.json({ centers: snap.empty ? EXAM_CENTERS : snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/centers", requireStaff("PROVINCIAL_COORDINATOR"), async (req, res) => {
  const b = req.body || {};
  const id = String(b.id || `c${Date.now()}`).slice(0, 16);
  await db.collection("centers").doc(id).set({ ...b, id, active: b.active !== false }, { merge: true });
  res.json({ ok: true, id });
});
app.get("/api/ops/users", requireStaff("CENTER_HEAD"), async (_req, res) => {
  const snap = await db.collection("users").limit(300).get();
  res.json({ users: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/users/:uid/verify", requireStaff("CENTER_HEAD"), async (req, res) => {
  const status = req.body?.status === "APPROVED" ? "APPROVED" : "REJECTED";
  const note = String(req.body?.note || "");
  await db.collection("users").doc(req.params.uid).set({
    verificationStatus: status,
    verificationNote: note,
    accountStatus: status === "APPROVED" ? "ACTIVE" : "PROVISIONAL",
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  }, { merge: true });
  await writeAuditLog(db, req.user, `NIC_${status}`, `users/${req.params.uid}`, note || status);
  res.json({ ok: true });
});
app.get("/api/ops/slips", requireStaff("CENTER_HEAD"), async (_req, res) => {
  const snap = await db.collection("payment_slips").limit(200).get();
  res.json({ slips: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/slips/:id/review", requireStaff("ACADEMY_DIRECTOR"), async (req, res) => {
  const approve = req.body?.status === "APPROVED";
  const slipRef = db.collection("payment_slips").doc(req.params.id);
  const snap = await slipRef.get();
  if (!snap.exists) return res.status(404).json({ error: "Slip not found." });
  const slip = snap.data();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const batch = db.batch();
  batch.set(slipRef, {
    status: approve ? "APPROVED" : "REJECTED",
    reviewNote: String(req.body?.note || ""),
    reviewedBy: req.user.email,
    reviewedAt: now
  }, { merge: true });
  const enrollId = `${slip.ownerId}_${slip.courseId}_${slip.monthKey}`.replace(/[^a-zA-Z0-9_-]/g, "_");
  batch.set(db.collection("enrollments").doc(enrollId), {
    id: enrollId,
    ownerId: slip.ownerId,
    courseId: slip.courseId,
    monthKey: slip.monthKey,
    status: approve ? "PAID" : "EXPIRED",
    source: "BANK_SLIP",
    updatedAt: now
  }, { merge: true });
  if (approve) {
    const invId = `inv_${Date.now()}`;
    batch.set(db.collection("invoices").doc(invId), {
      id: invId,
      invoiceNumber: `REC-${Date.now().toString().slice(-6)}`,
      ownerId: slip.ownerId,
      kind: "STUDENT_FEE",
      recipientName: slip.studentName,
      recipientEmail: "",
      recipientRef: slip.studentId,
      lineItems: [{ id: "1", description: `${slip.courseTitle} (${slip.monthKey})`, quantity: 1, unitPriceLkr: Number(slip.amountLkr || 0) }],
      subtotalLkr: Number(slip.amountLkr || 0),
      discountLkr: 0,
      totalLkr: Number(slip.amountLkr || 0),
      status: "PAID",
      dueDate: now.slice(0, 10),
      createdAt: now,
      updatedAt: now
    });
  }
  await batch.commit();
  await writeAuditLog(db, req.user, approve ? "SLIP_APPROVED" : "SLIP_REJECTED", `payment_slips/${slip.id}`, `${slip.studentId} - ${slip.monthKey}`);
  res.json({ ok: true });
});
app.get("/api/ops/invoices", requireStaff("ACADEMY_DIRECTOR"), async (_req, res) => {
  const snap = await db.collection("invoices").limit(200).get();
  res.json({ invoices: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/invoices", requireStaff("ACADEMY_DIRECTOR"), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `inv_${Date.now()}`;
  const items = Array.isArray(b.lineItems) ? b.lineItems : [];
  const subtotalLkr = items.reduce((acc, i) => acc + Number(i.quantity || 0) * Number(i.unitPriceLkr || 0), 0);
  const discountLkr = Math.max(0, Number(b.discountLkr || 0));
  const inv = {
    ...b,
    id,
    invoiceNumber: b.invoiceNumber || `INV-${(/* @__PURE__ */ new Date()).getFullYear()}-${String(Date.now()).slice(-4)}`,
    subtotalLkr,
    discountLkr,
    totalLkr: Math.max(0, subtotalLkr - discountLkr),
    status: b.status || "DRAFT",
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    createdAt: b.createdAt || (/* @__PURE__ */ new Date()).toISOString()
  };
  await db.collection("invoices").doc(id).set(inv, { merge: true });
  res.json({ ok: true, invoice: inv });
});
app.get("/api/ops/invoices/:id/pdf", requireStaff("ACADEMY_DIRECTOR"), async (req, res) => {
  const snap = await db.collection("invoices").doc(req.params.id).get();
  if (!snap.exists) return res.status(404).json({ error: "Invoice not found." });
  const pdf = await generateInvoicePdf(snap.data());
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${snap.data().invoiceNumber || "invoice"}.pdf"`);
  res.send(pdf);
});
app.get("/api/ops/tutes", requireStaff("CENTER_HEAD"), async (_req, res) => {
  const snap = await db.collection("tute_dispatches").limit(200).get();
  res.json({ dispatches: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/tutes", requireStaff("CENTER_HEAD"), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `tut_${Date.now()}`;
  const doc = { ...b, id, status: b.status || "PACKED", updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  await db.collection("tute_dispatches").doc(id).set(doc, { merge: true });
  res.json({ ok: true, dispatch: doc });
});
app.get("/api/ops/calendar", requireStaff("HALL_INVIGILATOR"), async (_req, res) => {
  const snap = await db.collection("calendar_events").limit(200).get();
  res.json({ events: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/calendar", requireStaff("CENTER_HEAD"), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `evt_${Date.now()}`;
  await db.collection("calendar_events").doc(id).set({ ...b, id }, { merge: true });
  res.json({ ok: true, id });
});
app.get("/api/ops/board", requireStaff("MARKING_PANELIST"), async (_req, res) => {
  const snap = await db.collection("board_cards").limit(200).get();
  res.json({ cards: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/board", requireStaff("MARKING_PANELIST"), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `brd_${Date.now()}`;
  await db.collection("board_cards").doc(id).set({ ...b, id, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
  res.json({ ok: true, id });
});
app.get("/api/ops/forms", requireStaff("CENTER_HEAD"), async (_req, res) => {
  const snap = await db.collection("forms").limit(100).get();
  const custom = snap.docs.map((d) => d.data());
  const slugs = new Set(custom.map((f) => f.slug));
  res.json({ forms: [...custom, ...BUILT_IN_FORM_TEMPLATES.filter((t) => !slugs.has(t.slug))] });
});
app.post("/api/ops/forms", requireStaff("CENTER_HEAD"), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `frm_${Date.now()}`;
  const slug = String(b.slug || id).toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const form = { ...b, id, slug, active: b.active !== false, createdBy: req.user.uid, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  await db.collection("forms").doc(id).set(form, { merge: true });
  await writeAuditLog(db, req.user, "FORM_SAVED", `forms/${id}`, form.title || slug);
  res.json({ ok: true, form });
});
app.get("/api/ops/forms/:id/responses", requireStaff("CENTER_HEAD"), async (req, res) => {
  const snap = await db.collection("form_responses").where("formId", "==", req.params.id).limit(300).get();
  res.json({ responses: snap.docs.map((d) => d.data()) });
});
app.get("/api/ops/forms/:id/export.csv", requireStaff("CENTER_HEAD"), async (req, res) => {
  const snap = await db.collection("form_responses").where("formId", "==", req.params.id).limit(1e3).get();
  const rows = snap.docs.map((d) => d.data());
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.answers || {})))];
  const csv = buildSafeCsv(
    ["ResponseID", "Respondent", "Status", "SubmittedAt", ...keys],
    rows.map((r) => [r.id, r.respondentEmail || "", r.status, r.submittedAt, ...keys.map((k) => r.answers?.[k] ?? "")])
  );
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="form-${req.params.id}.csv"`);
  res.send(csv);
});
app.get("/api/ops/messages", requireStaff("HALL_INVIGILATOR"), async (_req, res) => {
  const snap = await db.collection("messages").limit(200).get();
  const messages = snap.docs.map((d) => d.data()).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  res.json({ messages });
});
app.post("/api/ops/messages", requireStaff("CENTER_HEAD"), async (req, res) => {
  const b = req.body || {};
  const id = `msg_${Date.now()}_${crypto3.randomBytes(3).toString("hex")}`;
  const msg = {
    id,
    threadId: b.threadId || `thr_${Date.now()}`,
    channel: b.channel || "EMAIL",
    senderUid: req.user.uid,
    senderName: req.user.name,
    senderEmail: req.user.email,
    recipientUid: b.recipientUid || "",
    recipientEmail: b.recipientEmail || "",
    targetAudience: b.targetAudience || "",
    subject: String(b.subject || "").slice(0, 180),
    body: String(b.body || "").slice(0, 8e3),
    status: b.status || "SENT",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await db.collection("messages").doc(id).set(msg);
  await writeAuditLog(db, req.user, `MSG_${msg.channel}`, `messages/${id}`, msg.subject || "Broadcast");
  res.json({ ok: true, message: msg });
});
app.get("/api/ops/regrades", requireStaff("MARKING_PANELIST"), async (_req, res) => {
  const snap = await db.collection("regrade_tickets").limit(200).get();
  res.json({ tickets: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/regrades/:id/resolve", requireStaff("SUBJECT_LEAD"), async (req, res) => {
  const { status, resolutionNote } = req.body || {};
  await db.collection("regrade_tickets").doc(req.params.id).set({
    status: ["UPDATED", "DISMISSED", "IN_REVIEW"].includes(status) ? status : "IN_REVIEW",
    resolutionNote: String(resolutionNote || ""),
    resolvedBy: req.user.email,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  }, { merge: true });
  await writeAuditLog(db, req.user, "REGRADE_RESOLVE", `regrade_tickets/${req.params.id}`, status);
  res.json({ ok: true });
});
app.get("/api/ops/roles", requireStaff("SUPER_ADMIN"), async (_req, res) => {
  const snap = await db.collection("staff_roles").limit(200).get();
  res.json({ roles: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/roles", requireStaff("SUPER_ADMIN"), async (req, res) => {
  const b = req.body || {};
  if (!b.uid || !b.role) return res.status(400).json({ error: "UID and role are required." });
  const record = {
    uid: String(b.uid).trim(),
    email: String(b.email || "").trim().toLowerCase(),
    displayName: String(b.displayName || ""),
    role: String(b.role),
    provinceIds: Array.isArray(b.provinceIds) ? b.provinceIds : [],
    centerIds: Array.isArray(b.centerIds) ? b.centerIds : [],
    subjectIds: Array.isArray(b.subjectIds) ? b.subjectIds : [],
    linkedStudentUids: Array.isArray(b.linkedStudentUids) ? b.linkedStudentUids : [],
    ratePerScriptLkr: Number(b.ratePerScriptLkr || 150),
    active: b.active !== false,
    assignedBy: req.user.email,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await db.collection("staff_roles").doc(record.uid).set(record, { merge: true });
  await writeAuditLog(db, req.user, "ROLE_ASSIGNED", `staff_roles/${record.uid}`, `${record.email} -> ${record.role}`);
  res.json({ ok: true, role: record });
});
app.get("/api/ops/audit", requireStaff("ACADEMY_DIRECTOR"), async (_req, res) => {
  const snap = await db.collection("audit_logs").orderBy("createdAt", "desc").limit(150).get().catch(() => db.collection("audit_logs").limit(150).get());
  res.json({ logs: snap.docs.map((d) => d.data()) });
});
app.post("/api/ops/sandbox/seed", requireStaff("SUPER_ADMIN"), async (req, res) => {
  try {
    const out = await seedPilotSandbox(db, storage, req.user);
    await writeAuditLog(db, req.user, "SANDBOX_SEED", "system", "Seeded Pilot Sandbox v1");
    res.json({ ok: true, ...out });
  } catch (err) {
    console.error("sandbox seed error:", err);
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/ops/sandbox/wipe", requireStaff("SUPER_ADMIN"), async (req, res) => {
  try {
    const out = await wipePilotSandbox(db);
    await writeAuditLog(db, req.user, "SANDBOX_WIPE", "system", `Wiped ${out.deleted} pilot docs`);
    res.json({ ok: true, ...out });
  } catch (err) {
    console.error("sandbox wipe error:", err);
    res.status(500).json({ error: err.message });
  }
});
var distDir = path.join(rootDir, "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: "1h" }));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api/")) return res.status(404).json({ error: "Ops API route not found." });
    res.sendFile(path.join(distDir, "index.html"));
  });
}
var PORT = Number(process.env.PORT || 8081);
var HOST = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";
app.listen(PORT, HOST, () => {
  console.log(`Meridian Ops running at http://localhost:${PORT}`);
});
