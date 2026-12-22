# Meridian Academy — Google Stitch Design Brief

Use this brief in a **new local Google Stitch project** to generate high-fidelity Figma/HTML screens and responsive Light/Dark variants matching our live design tokens.

## Visual Policy
- **Zero emojis** — use crisp monochrome `lucide` line icons (`1.5px` stroke).
- **Zero stock clichés or Wikipedia images** — clean typography, geometric vector cards, animated `d3-geo` maps, and studio portrait frames.
- **Plain, polite, everyday copy** — no AI hype words or technical infrastructure names.

## Color & Typography Tokens

### 1. Meridian Ops — Light ("Synetica")
- Canvas: `#EDEDED`
- Surface Card: `#FFFFFF` (`border-radius: 18px`, `border: 1px solid rgba(0,0,0,0.08)`)
- Surface Muted: `#F4F4F6`
- Primary Accent (Mint): `#76FB91`
- Primary CTA: `#000000` fill, `#FFFFFF` text (`border-radius: 9999px`)
- Ink: `#000000` primary, `#666666` muted
- Fonts: `Outfit` / `Inter` / `Noto Sans Sinhala` UI, `JetBrains Mono` uppercase `10px` captions & tabular metrics.

### 2. Meridian Ops — Dark ("Fend Obsidian")
- Canvas: `#090B16` with subtle teal (`rgba(16,84,84,0.34)`) and indigo (`rgba(85,63,160,0.28)`) radial gradients
- Elevated Card: `#121626` (`border: 1px solid #282F45`)
- Primary Accent (Cyan-Mint): `#53F2C4`
- Secondary Accent (Amber): `#D98A3C`
- Primary CTA: `#53F2C4` fill, `#071916` text.

### 3. Meridian Student App — Light (Apple / M3 Clean) & Dark
- Clean frosted cards, generous spacing, high contrast `tabular-nums`, smooth `framer-motion` spring transitions, bilingual `EN / සිං` switcher.

## Stitch Screen Prompts (Batch 1 — Core Student Screens)
1. **Flagship Public Landing (`/`):** Clean Apple-like hero ("Island-wide learning & structured paper classes"), bilingual toggle, quick stats strip (`46 Centers`, `25 Districts`, `14 Subjects`), interactive 5-question sample MCQ preview card, animated Sri Lanka / World map card, featured courses grid.
2. **Student Dashboard & Courses:** Progress tick-bars, upcoming exam countdown, enrolled course overview with monthly theory/revision/paper tabs, recording access timer.
3. **Verification Center & Vertical Portrait Student ID Card:** Two-column card layout. Left: 5-step checklist (`Mobile`, `Email`, `Profile Image`, `NIC`, `Location`) with `5/5 · 100%` mint pill progress. Right: Floating `VERIFIED` badge above vertical portrait card with dark geometric wave header, framed student photo, crisp `MRD1` QR code, bold ID (`MRD-27-PHY-0001`), Code128 barcode, and `Download 300-DPI PNG` pill button.

## Stitch Screen Prompts (Batch 2 — 30-View Staff Ops Suite)
1. **01_Dashboard & 07/13_Analytics:** Sticky `240px` left rail, top Synetica search pill (`Ctrl+K`), aurora Live Pulse hero card with 34-tick bar, semicircle Arc Gauge, Needle Histogram with mint highlight bands, and full-width animated World & Sri Lanka 25-district map.
2. **Exam Studio, Blind Marking Queue & Payroll:** Split-pane rubric grader (left blind `ANON-*` script PDF, right numeric rubric inputs + remarks), immutable Marker Payroll table with LKR totals and press-and-hold `Hold to Settle` cyan-mint button.
3. **14/16/17_Invoices (3-Zone Live Builder):** Left editor with dynamic line items & discount, right live A4 preview toggleable Light/Dark, bottom saved ledger table with PDF export.
4. **08_Board, 15/19–24_Calendar, 02/04/05_Email, 11/25_Chat, 29_Forms:** Consistent `#EDEDED` / `#090B16` cards, pill tabs, `@dnd-kit` Kanban columns, Fillout-style multi-page form editor with Sri Lankan NIC/Phone/Slot Picker blocks.

## Concept References (in `docs/assets/`)
- `student-concept.jpg`
- `ops-light-concept.jpg`
- `ops-dark-concept.jpg`
