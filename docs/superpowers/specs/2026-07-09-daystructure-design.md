# Day-Structuring PWA — Design Spec

**Date:** 2026-07-09
**Status:** Approved (design), pending implementation plan
**Working title:** *Shape* (the app asks "what shape is today?" — rename freely; not load-bearing)

## 1. Purpose

A monochrome, single-purpose, phone-first app for structuring the day. Its behavioral
thesis: **withhold all metrics until a periodic report** so the user cannot re-tune the
system daily or spiral into the quit-urge that visible scores/streaks produce. It pairs a
swipeable schedule of named templates with no-scar, descriptive-only outcome logging,
minimal daily surface, and structural edits deferred to the next morning.

The design deliberately matches the user's thinking patterns:
- **Less daily logging surface** — anchor blocks only, chips over typing.
- **Once-a-day template prompt** — offloads initiation.
- **Deferred structural edits** — no mid-day re-tuning.
- **An early "first-light" report** — keeps the loop alive before the first full week.

## 2. Non-goals (YAGNI)

- No scores, grades, percentages, streaks, or trend lines anywhere outside a report.
- No clock times on blocks (ordered sequence only).
- No accounts, no multi-user, no social features.
- No cloud sync in v1 (local + manual export/import only).
- No editable chip vocabulary (fixed by design — see §5).
- No dashboard/home screen of stats (a dashboard is a metrics surface).

## 3. Platform & stack

- **Installable phone PWA**, offline-first.
- **React + Vite**, `vite-plugin-pwa` for manifest + service worker.
- **Dexie** as a thin IndexedDB layer.
- **CSS scroll-snap** for the swipe picker (no gesture library).
- **Vitest + Testing Library** for tests (test-first).
- Monochrome visual design; typographic, minimal chrome.

## 4. Core mechanic — the day lifecycle

A day moves through exactly two states; the transition between them *is* the edit-lock.

```
NEW DAY ──▶ SETUP (unlocked) ──[ commit today's shape ]──▶ LIVE (locked) ──▶ (next day)
```

- **SETUP** (start of each day, before commit): the only place structure changes.
  - Swipe the template picker (Standard / Wash / Low Energy Day).
  - Edit structure: reorder, rename, add/remove blocks; create/rename/archive templates.
  - On report days, the Report appears here *first*, then hands off to Setup, so insight
    feeds the edits.
  - Ends when the user taps **"use this shape today."**
- **LIVE** (rest of the day, after commit): locked.
  - Allowed: log outcome chips + optional note on the day's blocks.
  - Blocked: structure edits, template edits, switching/re-picking today's template.
- **Day boundary:** a "new day" begins at first app-open after the local day-rollover hour
  (configurable in Settings; **default 04:00** so a late night still counts as the same day;
  see AppState).
- **No-scar rule:** if the user never commits on a given day, the day simply stays in SETUP.
  There is no "missed day" marker, no broken streak, no penalty.

### Metric withholding is structural, not willpower

No screen anywhere renders a count, total, percentage, streak, or trend — **except** the
Report screen, which only exists on report days. Between reports the app has no surface that
shows aggregates at all. This is the central anti-quit-urge guarantee and is enforced by the
absence of such components, not by a toggle.

## 5. Data model

Small and snapshot-based so history is never corrupted by later edits. Persisted to
IndexedDB via Dexie.

- **Template**
  `{ id, name, blocks: [{ id, label }] (ordered), archived: boolean }`
  Seeded with three defaults (Standard / Wash / Low Energy Day), fully editable in SETUP.

- **Chip vocabulary** — a **fixed global set** of neutral, non-judgmental descriptors:
  `flowed`, `dragged`, `swapped`, `didn't start`, `interrupted`.
  Not user-editable at runtime (an editable vocabulary would become another re-tuning
  surface). The word list may be revised in code, but stays fixed to the user.

- **DayLog**
  `{ date, templateName, blocks: [{ blockId, label, chips: string[], note?: string }] }`
  Stores a **snapshot** of block labels used that day, so editing a template later never
  rewrites a past record.

- **AppState**
  `{ dayRolloverHour, lastReportDate, firstLightShown, notificationsEnabled }`

- **Reports** are **computed on the fly** from DayLogs — never stored — so no aggregate sits
  in the data model to accidentally surface.

- **Export/Import** — JSON dump/restore of `{ templates, dayLogs, appState }`.

## 6. Screens & components

One screen at a time. No nav bar, no dashboard.

- **SetupScreen** (SETUP): swipeable template picker (scroll-snap), each card showing its
  ordered blocks; an unobtrusive **Edit** affordance for structure editing (reorder via
  up/down, rename, add/remove block, create/rename template); a single **"use this shape
  today"** commit button. On report days, ReportScreen precedes it.
- **LiveScreen** (LIVE): today's ordered blocks as a plain list. Tapping a block opens the
  **chip sheet** (descriptor chips + collapsed "+ add a word"). This is the entire mid-day
  surface — no counts, no progress bar.
- **ReportScreen**: appears only on report days, in the morning; renders light counts +
  patterns; a single **"start today"** button continues into Setup.
- **SettingsScreen**: minimal, from a small corner affordance — day-rollover hour,
  notifications toggle, **Export / Import**. No stats.

**Structure:** flat tree. `App` owns the day state machine → renders one of the four
screens. State + persistence live in small hooks: `useDayState`, `useTemplates`,
`useDayLog`. Screens stay presentational and testable.

## 7. Reports

- **First-light:** shown once, after the **3rd committed day**. Early enough to keep the loop
  alive before a full week.
- **Weekly:** every 7 days after first-light, computed over the days since the last report.
- **Gating:** reports appear only in the morning (SETUP), before structural edits and commit.
- **Content:** light counts + patterns. No grades. Examples:
  - "5 of 7 days logged"
  - "Standard ×4, Wash ×2, Low Energy ×1"
  - "Deep Work: mostly dragged"
  - "Mornings: mostly flowed"
- Report render logic reads only DayLogs; it is the sole component permitted to aggregate.

## 8. Daily prompt & push (honest scoping)

A truly *scheduled* daily push on an iOS PWA cannot be done purely serverless (Web Push
needs a server with VAPID keys to send; iOS lacks reliable on-device scheduling APIs).
Therefore:

- **v1 (fully serverless, ships first):** the **on-open picker** is the initiation
  mechanism. Opening the app makes the template picker unavoidably the first thing shown.
  No backend, no notification permissions. Delivers the "offload initiation" goal on its own.
- **Phase 2 (opt-in, small):** add a minimal push sender — a tiny scheduled serverless
  function (e.g. a free cron hitting a `web-push` endpoint) + the permission flow. Added only
  if the on-open habit proves insufficient. The `notificationsEnabled` flag in AppState
  reserves the seam.

## 9. Error handling

- **IndexedDB failures** (private mode, quota): surface a plain message; fall back to keeping
  the current session in memory so the day is never a blank wall.
- **Import** validates JSON shape before overwriting and confirms first (import is
  destructive); UI suggests exporting first.
- **Corrupt/missing templates on load:** reseed the three defaults.
- No silent data loss.

## 10. Testing (test-first)

Vitest + Testing Library. Priority coverage:
1. **Day state machine** — commit locks structure; new-day unlocks; an uncommitted day
   leaves no scar.
2. **Report gating** — no aggregate renders outside report days; first-light fires exactly
   once on the 3rd committed day; weekly cadence holds.
3. **Snapshot integrity** — editing a template does not mutate past DayLogs.
4. **Chip logging** round-trips through IndexedDB.
5. **Export/import** round-trips losslessly.

## 11. Open items for implementation planning

- Exact default block sets for the three seed templates.
- Visual/typographic spec for the monochrome theme.
- Precise report copy templates and the aggregation rule behind "mostly X" (e.g. the modal
  chip per block across the period).
