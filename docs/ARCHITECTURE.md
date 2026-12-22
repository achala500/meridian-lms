# Meridian Academy — System Architecture & Hierarchy

> Island-wide Sri Lankan Learning Management System, Exam Paper Engine, Human Marking Distribution Suite, Cryptographic QR Student ID Platform, Form Studio, and Operations CRM.

## 1. Dual-Service Architecture

```mermaid
flowchart LR
  subgraph Client["User Interfaces (Isolated Origins)"]
    APP["meridian-app\nStudent Portal & Public Landing\nApple / M3 Light + Fend Dark"]
    OPS["meridian-ops\n30-View Staff CRM & Ops Console\nSynetica Light + Fend Obsidian Dark"]
  end

  subgraph Core["Shared Cloud Core (asia-east1)"]
    AUTH["Firebase Authentication\nGoogle Sign-In Only"]
    DB["Firestore Enterprise\nmeridian-lms-db (Strict Rules)"]
    STORE["File Storage Adapter\nMagic Bytes + SHA-256 + Chunked Blobs"]
    PDF["PDF Engine\npdf-lib Watermarking + Optional qpdf"]
    KEYS["Ed25519 Signing Keypair\nsystem_keys/id_card_signing"]
  end

  APP -->|ID Token| AUTH
  OPS -->|ID Token + Staff Check| AUTH
  APP --> DB
  OPS --> DB
  APP --> STORE
  OPS --> STORE
  APP --> PDF
  OPS --> PDF
  APP --> KEYS
  OPS --> KEYS
```

## 2. 8-Tier Role Hierarchy (Strict RBAC)

```mermaid
flowchart TD
  SA["SUPER_ADMIN (Rank 100)\nFull system, payroll settlement, sandbox, RBAC"]
  AD["ACADEMY_DIRECTOR (Rank 90)\nBank slip approval, invoices, audit logs, payroll approval"]
  PC["PROVINCIAL_COORDINATOR (Rank 80)\nProvince centers, schedules, regional monitoring"]
  CH["CENTER_HEAD (Rank 70)\nNIC verification, tutes, local student roster, forms"]
  SL["SUBJECT_LEAD (Rank 65)\nPapers, answer keys, staged release, regrades"]
  MP["MARKING_PANELIST (Rank 50)\nAtomic blind marking queue, personal payroll view"]
  HI["HALL_INVIGILATOR (Rank 40)\nOffline QR/Code128 gate scanner, attendance sync"]
  PG["PARENT_GUARDIAN (Rank 20)\nLinked student attendance & released reports"]
  ST["STUDENT (Rank 10)\nLMS, papers, ID card, slips, regrades, rewards"]

  SA --> AD --> PC --> CH
  AD --> SL --> MP
  CH --> HI
  ST --- PG
```

## 3. Exam Lifecycle & Zero Double-Marking Flow

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SCHEDULED
  SCHEDULED --> OPENING_SOON
  OPENING_SOON --> LIVE
  LIVE --> CLOSED
  CLOSED --> MARKING
  MARKING --> QA_AUDIT
  QA_AUDIT --> RELEASED
  RELEASED --> REGRADE_OPEN
  REGRADE_OPEN --> RELEASED
```

- **4 Exam Modes:** `NORMAL`, `SPLIT` (Part I / Part II separate windows), `ALT_SESSION` (alternate sitting), `COMBINED_SPLIT` (merged cross-paper weighting).
- **Part I MCQ Integrity:** Answer keys live solely in `paper_answer_keys`, blocked from browser clients in `firestore.rules`. Grading runs strictly server-side.
- **Part II Blind Marking:** Panelists claim one `ANON-*` script inside an atomic Firestore transaction (`45-minute` lease). Student identity is stripped before returning to panelists.
- **Immutable Marker Payroll:** Submitting a rubric grade atomically appends a `PENDING_QA` entry to `marker_payout_ledger` (`LKR` rate snapshot). Only `ACADEMY_DIRECTOR` approves and `SUPER_ADMIN` settles via `HoldToConfirmButton`.
- **Staged Release:** Requires `X-Confirm-Hold: true`. Computes mean, standard deviation, composite **Z-score**, competition-tie **Island / District / Center / Class ranks**, and **Reward Points** (115-pt formula).

## 4. Ed25519 Signed Student ID & Offline Gate Scanner

```mermaid
sequenceDiagram
  participant S as Student Portal
  participant API as meridian-app Server
  participant DB as meridian-lms-db
  participant G as Hall Gate Scanner (Offline)

  S->>API: Complete 5-Step Verification (Mobile, Email, Photo, NIC, Location)
  API->>DB: Read/Generate Ed25519 keypair (system_keys/id_card_signing)
  API-->>S: Vertical Portrait Card + Signed QR (MRD1.<payload>.<sig>) + Code128
  G->>API: Pre-event Sync (SPKI Public Key + Paid Roster Cache)
  G->>G: Scan QR (jsQR) + Verify Signature via WebCrypto Ed25519 (No Network Needed)
  G->>API: Post-event Idempotent Sync (attendance_scans)
```

## 5. Module Map

| Service | Modules |
|---|---|
| `meridian-app` | Public Flagship Landing, Dashboard + Live Geo Map, Courses & Overview/Content, Papers & Timed MCQ Runner, Part II PDF Upload, Reports & Z-Score Trends, Forms Runner, Schedule, Centers (`c001`–`c046`), Teachers, Messages, Tutes, Invoices/Bank Slips, Rewards, 5-Step Verification Center & Vertical ID Card (`300-DPI PNG`). |
| `meridian-ops` | `01_Dashboard`, `02/04/05_Email`, `03/06/09_Contacts & NIC/Tutes`, `07/13_Analytics`, `08_Board` + `10_Detail`, `11/25_Chat`, `12/18_Audit Logs`, `14/16/17_Invoices & 3-Zone Builder`, `15/19–24_Calendar`, `26/27_Governance & Sandbox`, `28_SignIn`, `29_Form Studio`, Exam Studio, Blind Marking Queue, Regrades, Marker Payroll, Offline Gate Scanner, Centers Editor. |

## 6. Security Controls Summary

- Isolated Cloud Run origins (`meridian-app` vs `meridian-ops`) with CSP, Helmet, CORS, and rate limiting.
- Zero hardcoded passwords/passkeys; Google Sign-In verified server-side via Firebase Admin ID tokens.
- Server-enforced magic-byte file verification, SHA-256 hashing, `X-Content-Type-Options: nosniff`, and 14 MB upload cap.
- Diagonal NIC watermarking on downloadable exam PDFs (`pdf-lib`, optional `qpdf` encryption).
- CWE-1236 CSV formula neutralization (`buildSafeCsv`) on every payroll and form response export.
- Strict `firestore.rules` denying browser client access to answer keys, signing keys, raw file chunks, and direct financial/score mutations.
