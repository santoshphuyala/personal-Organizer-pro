# Personal Organizer Pro — v3.1

A single-file, offline-capable personal finance and task organizer. Open `index.html` in any modern browser; all data stays in your browser's `localStorage`. v3.0 added a full Bikram Sambat (BS) / Gregorian (AD) calendar, one-line **Smart Entry**, recurring entries, offline insights, and a long list of bug/security fixes. v3.1 refreshes the interface with a three-row, no-scroll navigation and a cohesive mobile-first design.

> `Porg 7 new parts.html` is a frozen v2.0 snapshot kept for reference. **`index.html` is the app** — always open that one.

---

## What's new in v3.1 — UI refresh

- **Three-row navigation on every screen**: Dashboard / Income / Spending / To-Do / Shopping / Settings are laid out in a fixed **3 rows × 2 columns** grid. The old horizontal-scrolling tab strip is gone; labels wrap instead of forcing sideways scrolling.
- **Mobile-first header**: compact logo with a live `AD / BS` date subtitle, glassy action chips, and icon-only controls on small screens (each still has an accessible name and tooltip).
- **Cohesive visual system**: soft gradient canvas, refined typography, consistent radii/shadows/spacing, a modern stat-card palette, gradient buttons, focused form fields, rounded tables, modals, alerts, insights and quick-action tiles — with dedicated dark-mode tokens.
- **Accessibility & motion**: `aria-current="page"` on the active tab, explicit `type="button"` on nav buttons, visible `:focus-visible` rings, and `prefers-reduced-motion` support.
- **Regression coverage**: 5 new jsdom checks assert the six-tab grid, computed `overflow-x: visible`, wrapping labels, `aria-current`, the live AD/BS subtitle and accessible header controls (55 + 6 tests total).

---

## What's new in v3.0

### 1. AD ⇄ BS date picker toggle, everywhere
- **Every** date field (income/spending modal dates, all four Quick Add dates, all filter date ranges, task due dates, task/shopping reminder datetimes, Smart Entry date, recurring start date) has its own `AD ⇄ BS` button.
- A global **AD / BS** chip in the header (and Settings → Date & Calendar) switches all fields at once and changes how dates are displayed in tables, dashboard labels and charts.
- In BS mode the native date input is replaced by a BS year / month / day picker (plus a time field for reminders). Dates are **always stored as AD `YYYY-MM-DD`**, so backups, CSVs, filters and charts stay portable.
- Month boundaries for "this month", budgets, 6-month charts and insights follow the **BS month** when BS mode is on. A `Monthly (BS)` recurrence respects real BS month lengths.
- Optional "Show both AD and BS dates", plus three BS display styles: `Mangsir 25, 2083`, `2083-08-25`, `मंसिर २५, २०८३`.
- Calendar source: [`data/bs_calendar_2000_2199.csv`](data/bs_calendar_2000_2199.csv) (BS 2000–2199 / AD 1943-04-14 → 2143-04-15). It is embedded in `index.html` as a compact 2.4 KB string; regenerate with `python3 tools/gen_bs_calendar.py`.
  - **Accuracy note:** the CSV marks BS 2000–2083 as *attested*, 2084 as *corroborated projection*, 2085–2099 as *projection*, and 2100+ as *extrapolation*. Settings shows the tier for today's date, and Smart Insights warns when you're on projected data. Verify official dates for critical records in those years.

### 2. Quick Entry + Smart Entry (offline "AI")
- Quick Add forms now accept a date, a description, an estimated price, validate amounts/quantities, support **Enter** to submit, warn about duplicates, and reset intelligently.
- **Smart Entry** (floating button or `Ctrl/⌘ + K`) parses one line of plain English or Nepali entirely in the browser. It detects:
  - **Type**: income / expense / task / shopping (with explicit prefixes like `task:`).
  - **Amount**: `Rs 450`, `रू ४५०`, `1.2k`, `2 lakh`, currency symbols.
  - **Date**: `today`, `yesterday`, `भोलि`, `in 3 days`, `next friday`, `on the 1st`, `Dec 11`, `2026-12-11`, BS dates `2083-08-25`, `मंसिर २५`, `2083-08-25 BS`.
  - **Time**: `5pm`, `17:00`, `५ बजे`.
  - **Category**: keyword rules + your own history + corrections you make in the preview (learned rules are stored locally and can be reset in Settings).
  - **Priority** (`urgent` → High), **payment method** (`by card`, `esewa`, `नगद`…), **quantity** (`2 kg`, `x3`), and **repeats** (`monthly`, `weekly`, `हर महिना`…).
  - A live preview shows a confidence score and an explanation of every decision; all fields remain editable before saving.
- Examples: `spent Rs 450 on lunch yesterday`, `salary 50000 today`, `2083-08-25 खर्च 1200 किराना`, `remind me to submit report tomorrow 5pm urgent`, `monthly rent 18000 on the 1st`.
- No network calls, no API keys, no data leaves the browser.

### 3. Recurring entries
- Add a rule from Settings, choose "Repeat" when saving an income/expense/task, or let Smart Entry detect `monthly` / `weekly` / `daily`.
- Frequencies: daily, weekly, monthly (AD), monthly (BS), yearly. Due occurrences are generated automatically on app open, idempotently (no duplicates), with a safety cap. Rules can be paused or deleted; generated entries are tagged with `recurringId`.

### 4. Smart Insights (offline, rule-based)
- Savings rate, budget pace vs. days elapsed, top spending category, period-over-period change, overdue / upcoming tasks, planned purchases vs. remaining budget, unusual-spend detection, recurring-rule summary and calendar-data quality warnings — recomputed from your own data.

### 5. Other recommended additions
- Keyboard shortcuts: `Ctrl/⌘+K` Smart Entry, `Ctrl/⌘+Z` undo, `Ctrl/⌘+Y` (or `Ctrl+Shift+Z`) redo, `Esc` closes dialogs, `Enter` submits Quick Add.
- Nav badges now show due tasks, pending shopping items and upcoming reminders (they were dead elements before).
- Graceful degradation when CDN libraries are unavailable: charts show a note, Excel/PDF exports explain the fallback, and CSV export works fully offline.
- CSV export includes a `Date (BS)` column, properly escapes quotes/commas/newlines, and guards against spreadsheet formula injection.
- CSV import now handles quoted fields, embedded newlines, header rows (by name), AD/BS dates, invalid rows and safe IDs.

---

## Bug review — what was fixed

| Area | Bug |
|---|---|
| Dashboard Quick Actions | `switchTab()` relied on the global `event` and `closest('.nav-tab')`; all four quick-action buttons threw and did nothing. Now uses `data-tab` and works programmatically. |
| Bulk delete | `bulkDelete('todo')` wrote to `appData.todo` (undefined) and rendered with a wrong key. Crashed instead of deleting tasks. |
| Undo / Redo | `saveToHistory()` was called *before* mutations, so undo skipped a state and redo was a no-op. History is now recorded by `saveData()` after each data change, with keyboard shortcuts that the README promised. |
| Duplicate expenses | Saving an already-purchased shopping item created a **new** expense every time. Now a `linkedExpenseId` updates the existing expense, and un-purchasing removes it. |
| Duplicate IDs | `Date.now()` / `Date.now() + 1` could collide. Replaced with a monotonic `uid()` seeded from existing records. |
| XSS | User text (sources, descriptions, categories, titles, notes, file names, tags, alerts) was injected into `innerHTML`. Escaped everywhere; category `<option>`s are built with DOM APIs. |
| Timezone | `toISOString()` produced UTC dates (wrong day near midnight in Nepal) and `new Date('YYYY-MM-DD')` parsed as UTC (wrong day in the Americas). Added local-date helpers. |
| Shopping summary | Marking an item purchased in the modal added an expense even when the checkbox/price was cleared; no validation on negative/zero amounts. |
| CSV import/export | Naive `split(',')` broke on quoted commas; header rows were imported as data; no validation; exports broke on quotes/newlines and allowed formula injection. |
| Backup / restore | Any JSON file could replace `appData` with an invalid shape and brick the app; merge ignored recurring rules. Both paths validate and normalise now. |
| Stale summaries | `renderIncome()` returned early on an empty filter result, leaving the summary showing old totals. |
| PIN security | The 4-digit PIN was stored in plaintext in `localStorage`. Now stored as a salted SHA-256 hash (Web Crypto) with a fallback for older browsers; legacy plaintext PINs still unlock. |
| Missing activity data | `updateRecentActivities()` crashed on records without `createdAt` (old backups / imports). |
| Badges | `dashboardBadge`, `todoBadge`, `shoppingBadge` were never updated. |
| `beforeunload` | The app prompted "leave site?" on every reload even though everything was already saved. Removed. |
| CDN failures | `updateDashboard()` threw when Chart.js was missing, aborting the rest of dashboard rendering. Guarded. |
| Settings | `resetToDefaults()` produced a partial settings object (missing `defaultCurrency` and other keys). Now uses one `makeDefaultSettings()` source of truth. |
| Attachments | No file-type validation and no total-size guard, so a few large files could exceed the localStorage quota. |

**Known limitations:** the PIN is a privacy screen, not encryption — anyone with access to your browser profile can still read the underlying data. All data lives in `localStorage` (typically ~5 MB); use Backup regularly. Chart.js, jsPDF, SheetJS and Font Awesome are CDN-loaded; CSV export/import, the calendar and all core features work without them. BS dates after 2083 come from projected/extrapolated calendar data (see above).

---

## Installation and usage

1. Open `index.html` in Chrome, Firefox or Edge (double-click, or serve the folder over HTTP).
2. Optional: set currency, budget, categories and defaults in **Settings**, then click **Save All Settings**.
3. Toggle **AD / BS** in the header (or per field) to use Nepali dates. Stored data is unaffected by switching.
4. Add data with the Quick Add forms, the modals, or `Ctrl/⌘ + K` → Smart Entry.
5. Back up with **Backup** (JSON); restore with **Restore** (merge or replace). Export per-section CSV/Excel/PDF.
6. Optional: enable browser notifications and a PIN in Settings.

### Keyboard shortcuts
`Ctrl/⌘+K` Smart Entry · `Ctrl/⌘+Z` undo · `Ctrl/⌘+Y` redo · `Enter` submit Quick Add · `Esc` close dialog · clicking a modal backdrop also closes it.

---

## Repository layout

```
index.html                            the whole application (self-contained)
data/bs_calendar_2000_2199.csv        BS calendar source data (attached by the user)
tools/gen_bs_calendar.py              regenerates / verifies the embedded calendar
tests/run-tests.js                    50 headless DOM regression tests (jsdom)
tests/package.json                    test runner config
FEATURES                              v2.0 feature list + v3.0 additions
README.MD                             this file
Porg 7 new parts.html                 legacy v2.0 snapshot (not the app)
```

### Development / tests

```bash
# verify the embedded BS calendar matches the CSV
python3 tools/gen_bs_calendar.py --check
# regenerate it after editing the CSV
python3 tools/gen_bs_calendar.py

# run the DOM regression suite (needs Node.js 18+)
cd tests
npm install
npm test
```

The tests load the real `index.html` in jsdom, verify all 2,400 calendar month lengths against the CSV, exercise the AD/BS pickers, Smart Entry parsing (English + Nepali), recurring rules, undo/redo, CSV round-trips, XSS escaping, PIN hashing, and the three-row responsive navigation.

---

## Dependencies (CDN, optional)
Font Awesome 6.4.0 (icons), Chart.js (charts), jsPDF 2.5.1 (PDF export), SheetJS 0.18.5 (Excel export). No build step and no backend.

## Developer info
- **Developed by**: Santosh Phuyal
- **Email**: XYZ@gmail.com · **Contact**: +977-123456789
- **Version**: 3.1 (2026), built on v3.0 / v2.0 (2024)
- **License**: MIT (see below)

MIT License — Copyright (c) 2024 Santosh Phuyal. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
