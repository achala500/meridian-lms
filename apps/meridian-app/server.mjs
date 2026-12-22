// server-src/index.mjs
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import multer from "multer";
import path2 from "node:path";
import fs2 from "node:fs";
import { fileURLToPath } from "node:url";
import crypto4 from "node:crypto";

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
var DEMO_MCQ_QUESTIONS = [
  {
    id: "demo-phy-1",
    number: 1,
    subjectId: "physics",
    prompt: "A body starts from rest and moves with a uniform acceleration of 2 m s^-2. How far does it travel during the first 5 seconds?",
    promptSi: "\u0DB1\u0DD2\u0DC1\u0DCA\u0DA0\u0DBD\u0DAD\u0DCF\u0DC0\u0DBA\u0DD9\u0DB1\u0DCA \u0D86\u0DBB\u0DB8\u0DCA\u0DB7 \u0D9A\u0DBB\u0DB1 \u0DC0\u0DC3\u0DCA\u0DAD\u0DD4\u0DC0\u0D9A\u0DCA 2 m s^-2 \u0D92\u0D9A\u0DCF\u0D9A\u0DCF\u0DBB \u0DAD\u0DCA\u0DC0\u0DBB\u0DAB\u0DBA\u0D9A\u0DD2\u0DB1\u0DCA \u0D9C\u0DB8\u0DB1\u0DCA \u0D9A\u0DBB\u0DBA\u0DD2. \u0DB4\u0DC5\u0DB8\u0DD4 \u0DAD\u0DAD\u0DCA\u0DB4\u0DBB 5 \u0DAD\u0DD4\u0DC5 \u0D91\u0DBA \u0D9C\u0DB8\u0DB1\u0DCA \u0D9A\u0DBB\u0DB1 \u0DAF\u0DD4\u0DBB \u0D9A\u0DDC\u0DB4\u0DB8\u0DAB\u0DAF?",
    options: ["10 m", "15 m", "20 m", "25 m", "50 m"],
    correctIndex: 3,
    explanation: "s = ut + 1/2 a t^2 = 0 + 0.5 * 2 * 25 = 25 m."
  },
  {
    id: "demo-phy-2",
    number: 2,
    subjectId: "physics",
    prompt: "Two resistors of 6 ohm and 3 ohm are connected in parallel across a 6 V ideal battery. What total current leaves the battery?",
    promptSi: "6 ohm \u0DC4\u0DCF 3 ohm \u0DB4\u0DCA\u200D\u0DBB\u0DAD\u0DD2\u0DBB\u0DDD\u0DB0\u0D9A \u0DAF\u0DD9\u0D9A\u0D9A\u0DCA 6 V \u0DB4\u0DBB\u0DD2\u0DB4\u0DD6\u0DBB\u0DCA\u0DAB \u0DB6\u0DD0\u0DA7\u0DBB\u0DD2\u0DBA\u0D9A\u0DCA \u0DC4\u0DBB\u0DC4\u0DCF \u0DC3\u0DB8\u0DCF\u0DB1\u0DCA\u0DAD\u0DBB\u0D9C\u0DAD\u0DC0 \u0DC3\u0DB8\u0DCA\u0DB6\u0DB1\u0DCA\u0DB0 \u0D9A\u0DBB \u0D87\u0DAD. \u0DB6\u0DD0\u0DA7\u0DBB\u0DD2\u0DBA\u0DD9\u0DB1\u0DCA \u0DB4\u0DD2\u0DA7\u0DC0\u0DB1 \u0DB8\u0DD4\u0DC5\u0DD4 \u0DB0\u0DCF\u0DBB\u0DCF\u0DC0 \u0D9A\u0DDC\u0DB4\u0DB8\u0DAB\u0DAF?",
    options: ["1 A", "2 A", "3 A", "4 A", "6 A"],
    correctIndex: 2,
    explanation: "Equivalent resistance R = (6 * 3) / (6 + 3) = 2 ohm. Current I = V / R = 6 / 2 = 3 A."
  },
  {
    id: "demo-maths-3",
    number: 3,
    subjectId: "combined-maths",
    prompt: "What is the derivative of f(x) = x^3 - 6x^2 + 9x at x = 2?",
    promptSi: "x = 2 \u0DC4\u0DD2\u0DAF\u0DD3 f(x) = x^3 - 6x^2 + 9x \u0DC4\u0DD2 \u0DC0\u0DCA\u200D\u0DBA\u0DD4\u0DAD\u0DCA\u0DB4\u0DB1\u0DCA\u0DB1\u0DBA \u0D9A\u0DDC\u0DB4\u0DB8\u0DAB\u0DAF?",
    options: ["-3", "-1", "0", "3", "5"],
    correctIndex: 0,
    explanation: "f'(x) = 3x^2 - 12x + 9. At x = 2: 3(4) - 24 + 9 = -3."
  },
  {
    id: "demo-bio-4",
    number: 4,
    subjectId: "biology",
    prompt: "Which organelle is responsible for packaging and modifying proteins before secretion from a eukaryotic cell?",
    promptSi: "\u0DC3\u0DD6\u0DB1\u0DCA\u200D\u0DBA\u0DC2\u0DCA\u0DA7\u0DD2\u0D9A \u0DC3\u0DDB\u0DBD\u0DBA\u0D9A\u0DD2\u0DB1\u0DCA \u0DC3\u0DCA\u200D\u0DBB\u0DCF\u0DC0\u0DBA \u0D9A\u0DD2\u0DBB\u0DD3\u0DB8\u0DA7 \u0DB4\u0DD9\u0DBB \u0DB4\u0DCA\u200D\u0DBB\u0DDD\u0DA7\u0DD3\u0DB1 \u0DC0\u0DD9\u0DB1\u0DC3\u0DCA \u0D9A\u0DD2\u0DBB\u0DD3\u0DB8 \u0DC4\u0DCF \u0D87\u0DC3\u0DD4\u0DBB\u0DD4\u0DB8\u0DCA \u0D9A\u0DD2\u0DBB\u0DD3\u0DB8 \u0DC3\u0DD2\u0DAF\u0DD4 \u0D9A\u0DBB\u0DB1 \u0D89\u0DB1\u0DCA\u0DAF\u0DCA\u200D\u0DBB\u0DD2\u0DBA\u0DD2\u0D9A\u0DCF\u0DC0 \u0D9A\u0DD4\u0DB8\u0D9A\u0DCA\u0DAF?",
    options: ["Ribosome", "Golgi apparatus", "Lysosome", "Peroxisome", "Centrosome"],
    correctIndex: 1,
    explanation: "The Golgi apparatus modifies, sorts, and packages proteins into secretory vesicles."
  },
  {
    id: "demo-chem-5",
    number: 5,
    subjectId: "chemistry",
    prompt: "What is the pH of a 0.001 mol dm^-3 aqueous solution of HCl at 25 C (assuming complete dissociation)?",
    promptSi: "25 C \u0DC4\u0DD2\u0DAF\u0DD3 0.001 mol dm^-3 HCl \u0DA2\u0DBD\u0DD3\u0DBA \u0DAF\u0DCA\u200D\u0DBB\u0DCF\u0DC0\u0DAB\u0DBA\u0D9A pH \u0D85\u0D9C\u0DBA \u0D9A\u0DDC\u0DB4\u0DB8\u0DAB\u0DAF (\u0DB4\u0DD6\u0DBB\u0DCA\u0DAB \u0DC0\u0DD2\u0D9D\u0DA7\u0DB1\u0DBA \u0D8B\u0DB4\u0D9A\u0DBD\u0DCA\u0DB4\u0DB1\u0DBA \u0D9A\u0DBB\u0DB1\u0DCA\u0DB1)?",
    options: ["1", "2", "3", "4", "11"],
    correctIndex: 2,
    explanation: "[H+] = 10^-3 mol dm^-3, so pH = -log10(10^-3) = 3."
  }
];
var REWARD_CATALOG = [
  { id: "rew-book-phy", title: "2027 Physics Formula & Past Paper Pack", description: "Printed summary workbook delivered to your nearest center.", costPoints: 650, stock: 120, category: "STUDY" },
  { id: "rew-voucher-500", title: "LKR 500 Monthly Fee Credit", description: "Redeem once toward any monthly paper or theory class.", costPoints: 900, stock: 80, category: "VOUCHER" },
  { id: "rew-calc-kit", title: "Exam Hall Stationery Kit", description: "Clear pouch, black gel pens, ruler, and geometric set.", costPoints: 450, stock: 200, category: "MERCH" },
  { id: "rew-hoodie", title: "Meridian Scholars Tee", description: "Clean monochrome heavyweight cotton shirt.", costPoints: 1800, stock: 45, category: "MERCH" }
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

// ../../packages/shared/src/cryptoId.ts
function formatStudentId(batchYear, subjectCode, sequenceNum) {
  const yy = String(batchYear || "2027").slice(-2);
  const code = (subjectCode || "GEN").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3).padEnd(3, "X");
  const seq = String(Math.max(1, sequenceNum)).padStart(4, "0");
  return `MRD-${yy}-${code}-${seq}`;
}

// ../../packages/shared/src/security.ts
function isValidSriLankanNic(nic) {
  const clean = nic.replace(/[\s-]/g, "").toUpperCase();
  return /^([0-9]{9}[VX]|[0-9]{12})$/.test(clean);
}
function isValidSriLankanPhone(phone) {
  const clean = phone.replace(/[\s\-()]/g, "");
  return /^(\+?94|0)?7[0-9]{8}$/.test(clean);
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
  async function loadStaffRole2(decoded) {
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
  async function requireAuth2(req, res, next) {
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
  function requireStaff(minRole = "HALL_INVIGILATOR") {
    return async (req, res, next) => {
      await requireAuth2(req, res, async () => {
        try {
          const staff = await loadStaffRole2(req.user);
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
  return { requireAuth: requireAuth2, requireStaff, loadStaffRole: loadStaffRole2 };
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
function signStudentIdPayload(privateKeyPem, payload) {
  const jsonBytes = Buffer.from(JSON.stringify(payload), "utf8");
  const privKey = crypto.createPrivateKey(privateKeyPem);
  const sig = crypto.sign(null, jsonBytes, privKey);
  return `MRD1.${jsonBytes.toString("base64url")}.${sig.toString("base64url")}`;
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
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto3 from "node:crypto";
import { promisify } from "node:util";
var execFileAsync = promisify(execFile);
function safeAscii(str) {
  return String(str || "").replace(/[^\x20-\x7E]/g, " ");
}
async function stampNicWatermark(pdfBytes, { nic, studentId, paperTitle }) {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const stamp = `${safeAscii(nic || studentId)}  \u2022  ${safeAscii(studentId || "MERIDIAN")}  \u2022  ${(/* @__PURE__ */ new Date()).toISOString().slice(0, 16).replace("T", " ")}Z`;
  const cleanStamp = stamp.replace(/[^\x20-\x7E]/g, "|");
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    for (let y = 110; y < height; y += 220) {
      page.drawText(cleanStamp, {
        x: 38,
        y,
        size: 13,
        font,
        color: rgb(0.45, 0.48, 0.55),
        opacity: 0.22,
        rotate: degrees(28)
      });
    }
    page.drawText(`Licensed to ${safeAscii(studentId)} (${safeAscii(nic)}) | ${safeAscii(paperTitle || "Meridian Paper")}`, {
      x: 24,
      y: 16,
      size: 7.5,
      font: regular,
      color: rgb(0.4, 0.44, 0.52),
      opacity: 0.7
    });
  }
  doc.setTitle(safeAscii(paperTitle || "Meridian Academy Paper"));
  doc.setSubject(`Issued to ${safeAscii(studentId)}`);
  doc.setCreator("Meridian Academy");
  let outBytes = Buffer.from(await doc.save());
  let encrypted = false;
  if (nic && /^[0-9]{9}[VXvx]|[0-9]{12}$/.test(String(nic).trim())) {
    const tmpDir = os.tmpdir();
    const id = crypto3.randomBytes(6).toString("hex");
    const inPath = path.join(tmpDir, `mrd_in_${id}.pdf`);
    const outPath = path.join(tmpDir, `mrd_out_${id}.pdf`);
    try {
      await fs.writeFile(inPath, outBytes);
      const pw = String(nic).trim().toUpperCase();
      await execFileAsync("qpdf", ["--encrypt", pw, `${pw}_M`, "256", "--", inPath, outPath]);
      outBytes = await fs.readFile(outPath);
      encrypted = true;
    } catch {
    } finally {
      await fs.rm(inPath, { force: true }).catch(() => {
      });
      await fs.rm(outPath, { force: true }).catch(() => {
      });
    }
  }
  return { bytes: outBytes, encrypted };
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
async function generateReportCardPdf(user, submissions) {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595.28, 841.89]);
  page.drawRectangle({ x: 0, y: 745, width: 595.28, height: 96.89, color: rgb(0.14, 0.38, 0.92) });
  page.drawText("MERIDIAN ACADEMY \u2014 MARKS & RANK REPORT", { x: 40, y: 800, size: 15, font: bold, color: rgb(1, 1, 1) });
  page.drawText(`${safeAscii(user.displayName)} | ID: ${safeAscii(user.studentId || "Pending")} | Batch ${safeAscii(user.batchYear || "2027")}`, {
    x: 40,
    y: 774,
    size: 10,
    font: reg,
    color: rgb(0.92, 0.95, 1)
  });
  let y = 700;
  page.drawText("Released Paper Results", { x: 40, y, size: 12, font: bold });
  y -= 26;
  page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 22, color: rgb(0.95, 0.96, 0.98) });
  page.drawText("PAPER", { x: 48, y: y + 3, size: 8.5, font: bold });
  page.drawText("MCQ", { x: 270, y: y + 3, size: 8.5, font: bold });
  page.drawText("PART II", { x: 315, y: y + 3, size: 8.5, font: bold });
  page.drawText("TOTAL", { x: 375, y: y + 3, size: 8.5, font: bold });
  page.drawText("Z-SCORE", { x: 425, y: y + 3, size: 8.5, font: bold });
  page.drawText("ISLAND", { x: 485, y: y + 3, size: 8.5, font: bold });
  y -= 24;
  const released = (submissions || []).filter((s) => s.released);
  if (released.length === 0) {
    page.drawText("No released results recorded yet.", { x: 48, y, size: 10, font: reg });
  } else {
    for (const s of released.slice(0, 22)) {
      page.drawText(safeAscii(s.paperTitle || s.paperId).slice(0, 34), { x: 48, y, size: 9.5, font: reg });
      page.drawText(String(s.mcqScore ?? "-"), { x: 272, y, size: 9.5, font: reg });
      page.drawText(String(s.partTwoScore ?? "-"), { x: 320, y, size: 9.5, font: reg });
      page.drawText(`${s.totalScore ?? "-"} (${s.grade || "-"})`, { x: 375, y, size: 9.5, font: bold });
      page.drawText(String(s.zScore ?? "-"), { x: 428, y, size: 9.5, font: reg });
      page.drawText(`#${s.islandRank ?? "-"}`, { x: 488, y, size: 9.5, font: bold });
      y -= 22;
    }
  }
  return Buffer.from(await doc.save());
}

// server-src/index.mjs
var __dirname = path2.dirname(fileURLToPath(import.meta.url));
var rootDir = path2.resolve(__dirname, ".");
var firebaseConfig = JSON.parse(
  fs2.readFileSync(path2.join(rootDir, "firebase-applet-config.json"), "utf8")
);
var { auth, db } = initFirebaseAdmin(firebaseConfig);
var { requireAuth, loadStaffRole } = createAuthMiddleware({ auth, db });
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
        imgSrc: ["'self'", "data:", "blob:", "https://*.googleusercontent.com", "https://images.unsplash.com"],
        connectSrc: ["'self'", "https://*.googleapis.com", "https://*.firebaseio.com", "https://identitytoolkit.googleapis.com", "https://securetoken.googleapis.com"],
        frameSrc: ["'self'", "https://*.firebaseapp.com", "https://accounts.google.com"]
      }
    }
  })
);
app.use(compression());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use("/api", createRateLimiter({ windowMs: 6e4, max: 180 }));
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "meridian-app", storageDriver: storage.driver, time: (/* @__PURE__ */ new Date()).toISOString() });
});
app.get("/api/public/bootstrap", async (_req, res) => {
  try {
    const [centersSnap, coursesSnap, eventsSnap, publicPapersSnap] = await Promise.all([
      db.collection("centers").where("active", "==", true).limit(100).get().catch(() => ({ empty: true, docs: [] })),
      db.collection("courses").where("isPublic", "==", true).limit(50).get().catch(() => ({ empty: true, docs: [] })),
      db.collection("calendar_events").where("isPublic", "==", true).limit(50).get().catch(() => ({ empty: true, docs: [] })),
      db.collection("papers").where("isPublic", "==", true).limit(30).get().catch(() => ({ empty: true, docs: [] }))
    ]);
    const centers = !centersSnap.empty ? centersSnap.docs.map((d) => d.data()) : EXAM_CENTERS;
    const courses = coursesSnap.docs.map((d) => d.data());
    const events = eventsSnap.docs.map((d) => d.data());
    const papers = publicPapersSnap.docs.map((d) => {
      const p = d.data();
      const cleanQuestions = Array.isArray(p.mcqQuestions) ? p.mcqQuestions.map(({ correctIndex: _c, explanation: _e, ...q }) => q) : [];
      return { ...p, accessCode: void 0, mcqQuestions: cleanQuestions };
    });
    res.json({
      provinces: PROVINCES,
      districts: DISTRICTS,
      curricula: CURRICULA,
      subjects: SUBJECTS,
      centers,
      courses,
      events,
      papers,
      demoMcqs: DEMO_MCQ_QUESTIONS,
      rewards: REWARD_CATALOG,
      opsUrl: process.env.OPS_APP_URL || ""
    });
  } catch (err) {
    console.error("bootstrap error:", err);
    res.json({
      provinces: PROVINCES,
      districts: DISTRICTS,
      curricula: CURRICULA,
      subjects: SUBJECTS,
      centers: EXAM_CENTERS,
      courses: [],
      events: [],
      papers: [],
      demoMcqs: DEMO_MCQ_QUESTIONS,
      rewards: REWARD_CATALOG
    });
  }
});
app.get("/api/public/forms/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").slice(0, 80);
    const snap = await db.collection("forms").where("slug", "==", slug).limit(1).get();
    if (!snap.empty) {
      const form = snap.docs[0].data();
      if (!form.active) return res.status(404).json({ error: "Form is closed." });
      return res.json({ form });
    }
    const tpl = BUILT_IN_FORM_TEMPLATES.find((t) => t.slug === slug);
    if (tpl) return res.json({ form: tpl });
    return res.status(404).json({ error: "Form not found." });
  } catch {
    return res.status(500).json({ error: "Could not load form." });
  }
});
app.post("/api/public/forms/:slug/submit", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").slice(0, 80);
    const snap = await db.collection("forms").where("slug", "==", slug).limit(1).get();
    const form = !snap.empty ? snap.docs[0].data() : BUILT_IN_FORM_TEMPLATES.find((t) => t.slug === slug);
    if (!form || !form.active) return res.status(404).json({ error: "Form not available." });
    if (form.requiresAuth) return res.status(401).json({ error: "Please sign in with Google to submit this form." });
    let authedUser = null;
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      try {
        const decoded = await auth.verifyIdToken(authHeader.slice(7).trim());
        authedUser = { uid: decoded.uid, email: (decoded.email || "").toLowerCase(), name: decoded.name || decoded.email || "Student" };
      } catch {
      }
    }
    const answers = req.body?.answers && typeof req.body.answers === "object" ? req.body.answers : {};
    const respondentEmail = authedUser?.email || String(req.body?.email || "").slice(0, 200);
    const id = `fr_${Date.now()}_${crypto4.randomBytes(4).toString("hex")}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const record = {
      id,
      formId: form.id,
      formTitle: form.title,
      ownerId: authedUser?.uid || "public",
      respondentEmail,
      answers,
      status: "NEW",
      submittedAt: now
    };
    await db.collection("form_responses").doc(id).set(record);
    if (form.templateType === "SURVEY_FEEDBACK") {
      const topic = String(answers.f_topic || "Feedback");
      const detail = String(answers.f_message || Object.values(answers).join(" | ")).slice(0, 2e3);
      await db.collection("messages").doc(`msg_${id}`).set({
        id: `msg_${id}`,
        threadId: `thr_${id}`,
        channel: "CHAT",
        senderUid: authedUser?.uid || "public",
        senderName: authedUser?.name || respondentEmail || "Guest Student",
        senderEmail: respondentEmail,
        targetAudience: "STAFF",
        subject: `${topic} (${id})`,
        body: detail,
        status: "SENT",
        createdAt: now
      });
    }
    res.json({ ok: true, id });
  } catch (err) {
    console.error("public form submit error:", err);
    res.status(500).json({ error: "Could not save your response." });
  }
});
app.get("/api/me", requireAuth, async (req, res) => {
  try {
    const ref = db.collection("users").doc(req.user.uid);
    let snap = await ref.get();
    if (!snap.exists) {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const profile = {
        uid: req.user.uid,
        email: req.user.email,
        displayName: req.user.name,
        photoUrl: req.user.picture,
        batchYear: "2027",
        curriculum: "SL_AL",
        stream: "PHYSICAL_SCIENCE",
        verificationStatus: "UNSUBMITTED",
        accountStatus: "PROVISIONAL",
        rewardPoints: 0,
        language: "en",
        createdAt: now,
        updatedAt: now
      };
      await ref.set(profile);
      snap = await ref.get();
    }
    const [enrollSnap, staff] = await Promise.all([
      db.collection("enrollments").where("ownerId", "==", req.user.uid).get(),
      loadStaffRole(req.user)
    ]);
    res.json({
      profile: snap.data(),
      enrollments: enrollSnap.docs.map((d) => d.data()),
      isStaff: Boolean(staff && staff.active),
      staffRole: staff?.role || null,
      opsAppUrl: process.env.OPS_APP_URL || ""
    });
  } catch (err) {
    console.error("/api/me error:", err);
    res.status(500).json({ error: "Could not load your profile." });
  }
});
app.put("/api/me/profile", requireAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const updates = { updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    if (body.displayName) updates.displayName = String(body.displayName).trim().slice(0, 120);
    if (body.school !== void 0) updates.school = String(body.school).trim().slice(0, 140);
    if (body.address !== void 0) updates.address = String(body.address).trim().slice(0, 260);
    if (body.provinceId) updates.provinceId = String(body.provinceId).slice(0, 16);
    if (body.districtId) updates.districtId = String(body.districtId).slice(0, 32);
    if (body.centerId) updates.centerId = String(body.centerId).slice(0, 16);
    if (body.batchYear) updates.batchYear = String(body.batchYear).slice(0, 8);
    if (body.stream) updates.stream = String(body.stream).slice(0, 32);
    if (body.curriculum) updates.curriculum = String(body.curriculum).slice(0, 24);
    if (body.language && ["en", "si", "ta"].includes(body.language)) updates.language = body.language;
    if (body.photoFileId) updates.photoFileId = String(body.photoFileId).slice(0, 80);
    if (body.nicFrontFileId) updates.nicFrontFileId = String(body.nicFrontFileId).slice(0, 80);
    if (body.nicBackFileId) updates.nicBackFileId = String(body.nicBackFileId).slice(0, 80);
    if (body.phone !== void 0 && String(body.phone).trim()) {
      const cleanPhone = String(body.phone).trim();
      if (!isValidSriLankanPhone(cleanPhone)) {
        return res.status(400).json({ error: "Please enter a valid Sri Lankan mobile number (e.g. 0771234567)." });
      }
      updates.phone = cleanPhone;
    }
    if (body.nic !== void 0 && String(body.nic).trim()) {
      const cleanNic = String(body.nic).trim().toUpperCase();
      if (!isValidSriLankanNic(cleanNic)) {
        return res.status(400).json({ error: "Please enter a valid Sri Lankan NIC (12 digits or 9 digits + V/X)." });
      }
      const dup = await db.collection("users").where("nic", "==", cleanNic).limit(2).get();
      const taken = dup.docs.some((d) => d.id !== req.user.uid);
      if (taken) {
        return res.status(409).json({ error: "This NIC number is already registered on another account." });
      }
      updates.nic = cleanNic;
    }
    const ref = db.collection("users").doc(req.user.uid);
    const snap = await ref.get();
    const existing = snap.data() || {};
    if (!existing.studentId && (updates.batchYear || existing.batchYear)) {
      const subjectCode = (updates.stream || existing.stream) === "BIOLOGICAL_SCIENCE" ? "BIO" : "PHY";
      const seqNum = Math.floor(1e3 + crypto4.randomInt(0, 8999));
      updates.studentId = formatStudentId(updates.batchYear || existing.batchYear || "2027", subjectCode, seqNum);
    }
    await ref.set(updates, { merge: true });
    const updated = (await ref.get()).data();
    res.json({ ok: true, profile: updated });
  } catch (err) {
    console.error("profile update error:", err);
    res.status(500).json({ error: "Could not save your profile." });
  }
});
app.post("/api/me/submit-verification", requireAuth, async (req, res) => {
  try {
    const ref = db.collection("users").doc(req.user.uid);
    const snap = await ref.get();
    const u = snap.data();
    if (!u?.phone || !u?.nic || !u?.districtId) {
      return res.status(400).json({ error: "Add your mobile number, NIC, and district first." });
    }
    await ref.set({
      verificationStatus: "PENDING",
      verificationNote: "Submitted for 24-hour staff check.",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }, { merge: true });
    res.json({ ok: true, profile: (await ref.get()).data() });
  } catch (err) {
    console.error("submit verification error:", err);
    res.status(500).json({ error: "Could not submit verification." });
  }
});
app.post("/api/me/upload", requireAuth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Please select a file to upload." });
    const purpose = String(req.body?.purpose || "general").slice(0, 40);
    const allowedMimes = purpose === "essay_script" ? ["application/pdf"] : ["application/pdf", "image/png", "image/jpeg", "image/webp"];
    const result = await storage.saveFile({
      buffer: req.file.buffer,
      fileName: req.file.originalname,
      ownerId: req.user.uid,
      purpose,
      allowedMimes
    });
    res.json({ ok: true, file: result });
  } catch (err) {
    res.status(400).json({ error: err.message || "Upload rejected." });
  }
});
app.get("/api/files/:fileId", requireAuth, async (req, res) => {
  try {
    const file = await storage.readFile(req.params.fileId);
    if (!file) return res.status(404).json({ error: "File not found." });
    if (file.meta.ownerId !== req.user.uid) {
      const staff = await db.collection("staff_roles").doc(req.user.uid).get();
      if (!staff.exists || !staff.data()?.active) {
        return res.status(403).json({ error: "You do not have access to this file." });
      }
    }
    res.setHeader("Content-Type", file.meta.mimeType || "application/octet-stream");
    res.setHeader("Content-Disposition", `inline; filename="${file.meta.fileName || "file"}"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(file.buffer);
  } catch (err) {
    console.error("file stream error:", err);
    res.status(500).json({ error: "Could not download file." });
  }
});
app.get("/api/me/id-pass", requireAuth, async (req, res) => {
  try {
    const snap = await db.collection("users").doc(req.user.uid).get();
    const u = snap.data();
    if (!u) return res.status(404).json({ error: "Profile not found." });
    const studentId = u.studentId || formatStudentId(u.batchYear || "2027", u.stream === "BIOLOGICAL_SCIENCE" ? "BIO" : "PHY", 1001);
    if (!u.studentId) {
      await db.collection("users").doc(req.user.uid).set({ studentId }, { merge: true });
    }
    const keys = await getOrCreateSigningKeys(db);
    const payload = {
      sid: studentId,
      uid: req.user.uid,
      batch: u.batchYear || "2027",
      center: u.centerId || "c046",
      ver: 1
    };
    const token = signStudentIdPayload(keys.privateKeyPem, payload);
    res.json({
      studentId,
      token,
      payload,
      publicKeySpkiB64Url: keys.publicKeySpkiB64Url,
      verificationStatus: u.verificationStatus || "UNSUBMITTED",
      accountStatus: u.accountStatus || "PROVISIONAL"
    });
  } catch (err) {
    console.error("id-pass error:", err);
    res.status(500).json({ error: "Could not issue signed ID pass." });
  }
});
app.get("/api/papers", requireAuth, async (req, res) => {
  try {
    const [papersSnap, subsSnap] = await Promise.all([
      db.collection("papers").limit(50).get(),
      db.collection("submissions").where("ownerId", "==", req.user.uid).get()
    ]);
    const subByPaper = /* @__PURE__ */ new Map();
    subsSnap.docs.forEach((d) => {
      const s = d.data();
      subByPaper.set(s.paperId, s);
    });
    const papers = papersSnap.docs.map((d) => {
      const p = d.data();
      const cleanQuestions = Array.isArray(p.mcqQuestions) ? p.mcqQuestions.map(({ correctIndex: _c, explanation: _e, ...q }) => q) : [];
      const mySub = subByPaper.get(p.id) || null;
      return {
        ...p,
        accessCode: void 0,
        mcqQuestions: cleanQuestions,
        mySubmission: mySub ? {
          id: mySub.id,
          status: mySub.status,
          released: mySub.released,
          mcqScore: mySub.released || p.isPublicPaper ? mySub.mcqScore : void 0,
          partTwoScore: mySub.released ? mySub.partTwoScore : void 0,
          totalScore: mySub.released ? mySub.totalScore : void 0,
          zScore: mySub.released ? mySub.zScore : void 0,
          islandRank: mySub.released ? mySub.islandRank : void 0,
          districtRank: mySub.released ? mySub.districtRank : void 0,
          centerRank: mySub.released ? mySub.centerRank : void 0,
          grade: mySub.released ? mySub.grade : void 0,
          submittedAt: mySub.submittedAt
        } : null
      };
    });
    res.json({ papers });
  } catch (err) {
    console.error("/api/papers error:", err);
    res.status(500).json({ error: "Could not load papers." });
  }
});
app.get("/api/papers/:id/pdf", requireAuth, async (req, res) => {
  try {
    const pSnap = await db.collection("papers").doc(req.params.id).get();
    if (!pSnap.exists) return res.status(404).json({ error: "Paper not found." });
    const paper = pSnap.data();
    const fileId = req.query.medium === "si" ? paper.masterPdfSiFileId || paper.masterPdfFileId : paper.masterPdfFileId;
    if (!fileId) return res.status(404).json({ error: "Paper PDF has not been uploaded yet." });
    const file = await storage.readFile(fileId);
    if (!file) return res.status(404).json({ error: "Master PDF file missing." });
    if (paper.isPublicPaper) {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${paper.id}.pdf"`);
      return res.send(file.buffer);
    }
    const uSnap = await db.collection("users").doc(req.user.uid).get();
    const u = uSnap.data() || {};
    const stamped = await stampNicWatermark(file.buffer, {
      nic: u.nic || "UNVERIFIED-NIC",
      studentId: u.studentId || req.user.uid.slice(0, 10),
      paperTitle: paper.title
    });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("X-Watermark-Applied", "nic-diagonal");
    res.setHeader("X-Pdf-Encrypted", stamped.encrypted ? "aes256-nic" : "watermark-only");
    res.setHeader("Content-Disposition", `attachment; filename="${paper.id}-${u.studentId || "paper"}.pdf"`);
    res.send(stamped.bytes);
  } catch (err) {
    console.error("paper pdf error:", err);
    res.status(500).json({ error: "Could not prepare your watermarked paper PDF." });
  }
});
app.post("/api/papers/:id/submit", requireAuth, async (req, res) => {
  try {
    const paperId = req.params.id;
    const [pSnap, keySnap, uSnap, existingSnap] = await Promise.all([
      db.collection("papers").doc(paperId).get(),
      db.collection("paper_answer_keys").doc(paperId).get(),
      db.collection("users").doc(req.user.uid).get(),
      db.collection("submissions").where("paperId", "==", paperId).where("ownerId", "==", req.user.uid).limit(1).get()
    ]);
    if (!pSnap.exists) return res.status(404).json({ error: "Paper not found." });
    if (!existingSnap.empty) {
      return res.status(409).json({ error: "You already submitted this paper. Each paper can only be sent once." });
    }
    const paper = pSnap.data();
    const user = uSnap.data() || {};
    const mcqAnswers = req.body?.mcqAnswers && typeof req.body.mcqAnswers === "object" ? req.body.mcqAnswers : {};
    const partTwoPdfFileId = req.body?.partTwoPdfFileId ? String(req.body.partTwoPdfFileId).slice(0, 80) : void 0;
    let mcqScore = 0;
    const keys = keySnap.exists ? keySnap.data()?.answers || {} : {};
    const keyEntries = Object.entries(keys);
    if (keyEntries.length > 0) {
      let correct = 0;
      for (const [qId, correctIdx] of keyEntries) {
        if (Number(mcqAnswers[qId]) === Number(correctIdx)) correct += 1;
      }
      const maxMcq = Number(paper.mcqMaxMarks || 50);
      mcqScore = Number((correct / keyEntries.length * maxMcq).toFixed(2));
    }
    const subId = `sub_${paperId}_${req.user.uid.slice(0, 8)}_${crypto4.randomBytes(2).toString("hex")}`;
    const blindCode = `ANON-${crypto4.randomInt(1e3, 9999)}`;
    const isPublicPaper = Boolean(paper.isPublicPaper);
    const submission = {
      id: subId,
      paperId,
      paperTitle: paper.title,
      subjectId: paper.subjectId,
      ownerId: req.user.uid,
      studentId: user.studentId || "PENDING-ID",
      blindCode,
      districtId: user.districtId || "colombo",
      centerId: user.centerId || "c046",
      batchYear: user.batchYear || paper.batchYear || "2027",
      mcqAnswers,
      partTwoPdfFileId,
      status: isPublicPaper ? "RELEASED" : "SUBMITTED",
      claimStatus: isPublicPaper ? "COMPLETED" : "UNASSIGNED",
      mcqScore,
      partTwoScore: isPublicPaper ? 0 : void 0,
      totalScore: isPublicPaper ? mcqScore : void 0,
      percentage: isPublicPaper ? mcqScore : void 0,
      grade: isPublicPaper ? estimateAlGrade(mcqScore) : void 0,
      released: isPublicPaper,
      submittedAt: (/* @__PURE__ */ new Date()).toISOString(),
      releasedAt: isPublicPaper ? (/* @__PURE__ */ new Date()).toISOString() : void 0
    };
    await db.collection("submissions").doc(subId).set(submission);
    res.json({
      ok: true,
      submission: {
        id: subId,
        blindCode,
        status: submission.status,
        released: isPublicPaper,
        mcqScore: isPublicPaper ? mcqScore : void 0,
        grade: isPublicPaper ? submission.grade : void 0
      }
    });
  } catch (err) {
    console.error("paper submit error:", err);
    res.status(500).json({ error: "Could not submit your paper." });
  }
});
app.get("/api/public-papers/:id/rankings", async (req, res) => {
  try {
    const snap = await db.collection("submissions").where("paperId", "==", req.params.id).where("released", "==", true).limit(100).get();
    const list = snap.docs.map((d) => d.data());
    const ranks = assignCompetitionRanks(list.map((s) => ({ id: s.id, score: Number(s.totalScore ?? s.mcqScore ?? 0) })));
    const ranked = list.map((s) => ({
      rank: ranks.get(s.id) || 1,
      studentId: s.studentId,
      districtId: s.districtId,
      batchYear: s.batchYear,
      score: s.totalScore ?? s.mcqScore ?? 0,
      grade: s.grade || estimateAlGrade(s.percentage || s.mcqScore || 0)
    })).sort((a, b) => a.rank - b.rank).slice(0, 50);
    res.json({ rankings: ranked });
  } catch (err) {
    console.error("rankings error:", err);
    res.status(500).json({ error: "Could not load rankings." });
  }
});
app.get("/api/submissions/mine", requireAuth, async (req, res) => {
  try {
    const snap = await db.collection("submissions").where("ownerId", "==", req.user.uid).get();
    const submissions = snap.docs.map((d) => {
      const s = d.data();
      if (!s.released) {
        return {
          id: s.id,
          paperId: s.paperId,
          paperTitle: s.paperTitle,
          subjectId: s.subjectId,
          blindCode: s.blindCode,
          status: s.status,
          released: false,
          submittedAt: s.submittedAt
        };
      }
      const { claimedBy: _cb, claimedByEmail: _cbe, leaseExpiresAt: _le, ...safe } = s;
      return safe;
    });
    res.json({ submissions });
  } catch (err) {
    console.error("submissions mine error:", err);
    res.status(500).json({ error: "Could not load your submissions." });
  }
});
app.get("/api/reports/pdf", requireAuth, async (req, res) => {
  try {
    const [uSnap, sSnap] = await Promise.all([
      db.collection("users").doc(req.user.uid).get(),
      db.collection("submissions").where("ownerId", "==", req.user.uid).get()
    ]);
    const releasedSubs = sSnap.docs.map((d) => d.data()).filter((s) => s.released === true).map(({ claimedBy: _cb, claimedByEmail: _cbe, leaseExpiresAt: _le, ...safe }) => safe);
    const pdf = await generateReportCardPdf(uSnap.data() || req.user, releasedSubs);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="Meridian_Marks_Report.pdf"');
    res.send(pdf);
  } catch (err) {
    console.error("report pdf error:", err);
    res.status(500).json({ error: "Could not generate report PDF." });
  }
});
app.post("/api/regrades", requireAuth, async (req, res) => {
  try {
    const { paperId, submissionId, questionRef, reason } = req.body || {};
    if (!paperId || !submissionId || !reason) {
      return res.status(400).json({ error: "Paper, submission, and reason are required." });
    }
    const uSnap = await db.collection("users").doc(req.user.uid).get();
    const pSnap = await db.collection("papers").doc(String(paperId)).get();
    const id = `rg_${Date.now()}_${crypto4.randomBytes(3).toString("hex")}`;
    const ticket = {
      id,
      ownerId: req.user.uid,
      studentId: uSnap.data()?.studentId || "PENDING",
      paperId: String(paperId),
      paperTitle: pSnap.data()?.title || String(paperId),
      submissionId: String(submissionId),
      questionRef: String(questionRef || "General").slice(0, 60),
      reason: String(reason).slice(0, 1200),
      status: "OPEN",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await db.collection("regrade_tickets").doc(id).set(ticket);
    res.json({ ok: true, ticket });
  } catch (err) {
    console.error("regrade error:", err);
    res.status(500).json({ error: "Could not submit your appeal." });
  }
});
app.post("/api/payments/slip", requireAuth, async (req, res) => {
  try {
    const { courseId, courseTitle, monthKey, amountLkr, bankName, branch, reference, slipFileId } = req.body || {};
    if (!courseId || !monthKey || !amountLkr) {
      return res.status(400).json({ error: "Course, month, and amount are required." });
    }
    const uSnap = await db.collection("users").doc(req.user.uid).get();
    const u = uSnap.data() || {};
    const id = `slp_${Date.now()}_${crypto4.randomBytes(3).toString("hex")}`;
    const slip = {
      id,
      ownerId: req.user.uid,
      studentId: u.studentId || "PENDING",
      studentName: u.displayName || req.user.name,
      courseId: String(courseId),
      courseTitle: String(courseTitle || courseId),
      monthKey: String(monthKey),
      amountLkr: Number(amountLkr),
      bankName: String(bankName || "Bank Transfer"),
      branch: String(branch || ""),
      reference: String(reference || u.studentId || req.user.email),
      slipFileId: slipFileId ? String(slipFileId) : void 0,
      status: "PENDING",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const enrollId = `${req.user.uid}_${courseId}_${monthKey}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    const batch = db.batch();
    batch.set(db.collection("payment_slips").doc(id), slip);
    batch.set(db.collection("enrollments").doc(enrollId), {
      id: enrollId,
      ownerId: req.user.uid,
      courseId: String(courseId),
      monthKey: String(monthKey),
      status: "PENDING",
      source: "BANK_SLIP",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }, { merge: true });
    await batch.commit();
    res.json({ ok: true, slip });
  } catch (err) {
    console.error("slip submit error:", err);
    res.status(500).json({ error: "Could not submit bank slip." });
  }
});
app.get("/api/payments/invoices", requireAuth, async (req, res) => {
  try {
    const snap = await db.collection("invoices").where("ownerId", "==", req.user.uid).get();
    res.json({ invoices: snap.docs.map((d) => d.data()) });
  } catch {
    res.json({ invoices: [] });
  }
});
app.get("/api/invoices/:id/pdf", requireAuth, async (req, res) => {
  try {
    const snap = await db.collection("invoices").doc(req.params.id).get();
    if (!snap.exists) return res.status(404).json({ error: "Invoice not found." });
    const inv = snap.data();
    if (inv.ownerId && inv.ownerId !== req.user.uid) {
      const staff = await db.collection("staff_roles").doc(req.user.uid).get();
      if (!staff.exists || !staff.data()?.active) return res.status(403).json({ error: "Forbidden." });
    }
    const pdf = await generateInvoicePdf(inv);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${inv.invoiceNumber || "invoice"}.pdf"`);
    res.send(pdf);
  } catch (err) {
    console.error("invoice pdf error:", err);
    res.status(500).json({ error: "Could not generate invoice PDF." });
  }
});
app.get("/api/tutes", requireAuth, async (req, res) => {
  const snap = await db.collection("tute_dispatches").where("ownerId", "==", req.user.uid).get();
  res.json({ dispatches: snap.docs.map((d) => d.data()) });
});
app.post("/api/tutes/:id/confirm", requireAuth, async (req, res) => {
  const ref = db.collection("tute_dispatches").doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.ownerId !== req.user.uid) {
    return res.status(404).json({ error: "Dispatch not found." });
  }
  await ref.set({ status: "CONFIRMED", updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, { merge: true });
  res.json({ ok: true });
});
app.get("/api/forms", requireAuth, async (_req, res) => {
  const snap = await db.collection("forms").where("active", "==", true).limit(50).get();
  const custom = snap.docs.map((d) => d.data());
  const slugs = new Set(custom.map((f) => f.slug));
  const combined = [...custom, ...BUILT_IN_FORM_TEMPLATES.filter((t) => !slugs.has(t.slug))];
  res.json({ forms: combined });
});
app.post("/api/forms/:slug/submit", requireAuth, async (req, res) => {
  try {
    const slug = String(req.params.slug || "").slice(0, 80);
    const snap = await db.collection("forms").where("slug", "==", slug).limit(1).get();
    const form = !snap.empty ? snap.docs[0].data() : BUILT_IN_FORM_TEMPLATES.find((t) => t.slug === slug);
    if (!form) return res.status(404).json({ error: "Form not found." });
    const id = `fr_${Date.now()}_${crypto4.randomBytes(4).toString("hex")}`;
    const record = {
      id,
      formId: form.id,
      formTitle: form.title,
      ownerId: req.user.uid,
      respondentEmail: req.user.email,
      answers: req.body?.answers && typeof req.body.answers === "object" ? req.body.answers : {},
      status: "NEW",
      submittedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await db.collection("form_responses").doc(id).set(record);
    await writeAuditLog(db, req.user, "FORM_SUBMIT", `form_responses/${id}`, `Submitted ${form.title}`);
    res.json({ ok: true, id });
  } catch (err) {
    console.error("form submit error:", err);
    res.status(500).json({ error: "Could not submit form." });
  }
});
app.get("/api/messages", requireAuth, async (req, res) => {
  const [sentSnap, recSnap, annSnap] = await Promise.all([
    db.collection("messages").where("senderUid", "==", req.user.uid).limit(50).get(),
    db.collection("messages").where("recipientUid", "==", req.user.uid).limit(50).get(),
    db.collection("messages").where("channel", "==", "ANNOUNCEMENT").limit(20).get()
  ]);
  const map = /* @__PURE__ */ new Map();
  [...sentSnap.docs, ...recSnap.docs, ...annSnap.docs].forEach((d) => map.set(d.id, d.data()));
  const messages = [...map.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  res.json({ messages });
});
app.post("/api/messages", requireAuth, async (req, res) => {
  const { subject, body, threadId } = req.body || {};
  if (!body || !String(body).trim()) return res.status(400).json({ error: "Message cannot be empty." });
  const id = `msg_${Date.now()}_${crypto4.randomBytes(3).toString("hex")}`;
  const msg = {
    id,
    threadId: threadId ? String(threadId).slice(0, 80) : `thr_${req.user.uid}`,
    channel: "CHAT",
    senderUid: req.user.uid,
    senderName: req.user.name,
    senderEmail: req.user.email,
    recipientUid: "support",
    subject: String(subject || "Student Inquiry").slice(0, 160),
    body: String(body).slice(0, 4e3),
    status: "SENT",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await db.collection("messages").doc(id).set(msg);
  res.json({ ok: true, message: msg });
});
app.post("/api/rewards/redeem", requireAuth, async (req, res) => {
  try {
    const item = REWARD_CATALOG.find((r) => r.id === req.body?.itemId);
    if (!item) return res.status(404).json({ error: "Reward item not found." });
    const userRef = db.collection("users").doc(req.user.uid);
    const out = await db.runTransaction(async (tx) => {
      const uSnap = await tx.get(userRef);
      const pts = Number(uSnap.data()?.rewardPoints || 0);
      if (pts < item.costPoints) {
        throw new Error(`You need ${item.costPoints} points (you currently have ${pts}).`);
      }
      const nextPts = pts - item.costPoints;
      tx.update(userRef, { rewardPoints: nextPts, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
      const txId = `rew_${Date.now()}_${crypto4.randomBytes(3).toString("hex")}`;
      tx.set(db.collection("reward_orders").doc(txId), {
        id: txId,
        ownerId: req.user.uid,
        itemId: item.id,
        itemTitle: item.title,
        costPoints: item.costPoints,
        status: "ORDERED",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      return nextPts;
    });
    res.json({ ok: true, rewardPoints: out });
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not redeem reward." });
  }
});
var distDir = path2.join(rootDir, "dist");
if (fs2.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: "1h" }));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api/")) return res.status(404).json({ error: "API route not found." });
    res.sendFile(path2.join(distDir, "index.html"));
  });
}
var PORT = Number(process.env.PORT || 8080);
var HOST = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";
app.listen(PORT, HOST, () => {
  console.log(`Meridian Academy running at http://localhost:${PORT}`);
});
