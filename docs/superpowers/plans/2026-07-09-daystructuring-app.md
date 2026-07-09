# Day-Structuring PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a monochrome, offline-first phone PWA that structures the day with swipeable named templates and descriptive-only logging, withholding all metrics until a periodic report.

**Architecture:** A React + Vite PWA with a two-state day lifecycle (SETUP unlocked → LIVE locked). Pure domain modules (day state machine, report computation) sit under a Dexie/IndexedDB persistence layer; thin React hooks bind them to presentational screens. Aggregates are computed on the fly and rendered by exactly one component (the report), which only mounts on report days.

**Tech Stack:** React 18, TypeScript 5, Vite 5, `vite-plugin-pwa`, Dexie 4 (IndexedDB), Vitest + @testing-library/react + `fake-indexeddb` (test env), jsdom.

## Global Constraints

- **Platform:** installable phone PWA, offline-first. No backend, no accounts, no cloud sync in v1. No live push in v1 (on-open picker is the initiation mechanism; `notificationsEnabled` reserves the Phase 2 seam).
- **Metric withholding (hard rule):** no component renders any count, total, percentage, streak, or trend **except** `ReportScreen`, which only mounts on report days.
- **Chip vocabulary (fixed, verbatim, runtime-immutable):** `flowed`, `dragged`, `swapped`, `didn't start`, `interrupted`.
- **Template names (seed, verbatim):** `Standard`, `Wash`, `Low Energy Day`.
- **Commit button copy (verbatim):** `use this shape today`.
- **Day boundary:** a new day begins at first app-open after the local day-rollover hour; **default `dayRolloverHour = 4`** (04:00).
- **Reports:** first-light shows once after the **3rd committed day**; weekly shows every **7 days** after first-light; both render only in SETUP, before commit. "mostly X" = the modal chip for a block label across the period.
- **Schedule shape:** anchor blocks are an ordered sequence, **no clock times**.
- **Discipline:** DRY, YAGNI, TDD, frequent commits. TypeScript `strict` on.

---

## File Structure

```
package.json, vite.config.ts, tsconfig.json, index.html, vitest setup
public/            — icons + manifest assets
src/
  main.tsx                 — React root mount + SW registration
  App.tsx                  — day-state router: picks the screen to show
  types.ts                 — shared domain types (Template, Block, DayLog, AppState, Chip)
  domain/
    chips.ts               — CHIPS constant (fixed vocabulary)
    dayKey.ts              — dayKey(date, rolloverHour) → 'YYYY-MM-DD'
    dayState.ts            — pure: deriveDayState(todayLog) → 'SETUP' | 'LIVE'
    reports.ts             — computeReport(...) + isReportDue(...)
    seed.ts                — SEED_TEMPLATES (the three defaults)
  db/
    db.ts                  — Dexie subclass + schema
    templates.ts           — template CRUD + ensureSeeded
    dayLogs.ts             — daylog CRUD (getByKey, commit, logChips)
    appState.ts            — appstate get/patch (singleton row)
    transfer.ts            — exportData / importData (JSON)
  hooks/
    useAppData.ts          — loads templates + appState + today's log; exposes actions
  screens/
    SetupScreen.tsx        — picker + editor + commit; shows report first on report days
    LiveScreen.tsx         — today's blocks + chip logging
    ReportScreen.tsx       — the only aggregate surface
    SettingsScreen.tsx     — rollover hour, notifications toggle, export/import
  components/
    TemplatePicker.tsx     — scroll-snap swipe between templates
    TemplateEditor.tsx     — reorder/rename/add/remove blocks + template CRUD
    ChipSheet.tsx          — chip toggles + optional note
  styles/theme.css         — monochrome tokens
```

---

### Task 1: Project scaffold + test harness

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/vitest.setup.ts`, `src/styles/theme.css`
- Test: `src/App.test.tsx`

**Interfaces:**
- Consumes: nothing.
- Produces: a mounting React app; `App` default export (placeholder rendering the text `Shape`); Vitest configured with jsdom + `fake-indexeddb/auto` + jest-dom matchers.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "shape",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "dexie": "^4.0.8",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.8",
    "@testing-library/react": "^16.0.1",
    "@testing-library/user-event": "^14.5.2",
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "fake-indexeddb": "^6.0.0",
    "jsdom": "^25.0.0",
    "typescript": "^5.5.4",
    "vite": "^5.4.2",
    "vite-plugin-pwa": "^0.20.5",
    "vitest": "^2.0.5"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2021",
    "useDefineForClassFields": true,
    "lib": ["ES2021", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create `vite.config.ts`**

```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Shape',
        short_name: 'Shape',
        description: 'What shape is today?',
        theme_color: '#111111',
        background_color: '#111111',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/vitest.setup.ts'],
  },
})
```

- [ ] **Step 4: Create `index.html`, `src/styles/theme.css`, `src/main.tsx`**

`index.html`:
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#111111" />
    <title>Shape</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`src/styles/theme.css`:
```css
:root {
  --bg: #111111; --fg: #eeeeee; --muted: #888888; --line: #333333;
  color-scheme: dark;
}
* { box-sizing: border-box; }
html, body, #root { height: 100%; }
body {
  margin: 0; background: var(--bg); color: var(--fg);
  font: 16px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
  -webkit-font-smoothing: antialiased;
}
```

`src/main.tsx`:
```tsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/theme.css'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

- [ ] **Step 5: Create `src/vitest.setup.ts`**

```ts
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 6: Write the failing test `src/App.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react'
import App from './App'

test('renders the app name', () => {
  render(<App />)
  expect(screen.getByText('Shape')).toBeInTheDocument()
})
```

- [ ] **Step 7: Run test to verify it fails**

Run: `npm install && npm test`
Expected: FAIL — cannot resolve `./App`.

- [ ] **Step 8: Create minimal `src/App.tsx`**

```tsx
export default function App() {
  return <main>Shape</main>
}
```

- [ ] **Step 9: Run test to verify it passes**

Run: `npm test`
Expected: PASS (1 test).

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite + React + PWA + Vitest harness"
```

---

### Task 2: Domain types + fixed chip vocabulary + seed templates

**Files:**
- Create: `src/types.ts`, `src/domain/chips.ts`, `src/domain/seed.ts`
- Test: `src/domain/chips.test.ts`

**Interfaces:**
- Produces:
  - `type Chip = 'flowed' | 'dragged' | 'swapped' | "didn't start" | 'interrupted'`
  - `const CHIPS: readonly Chip[]`
  - `interface Block { id: string; label: string }`
  - `interface Template { id: string; name: string; blocks: Block[]; archived: boolean }`
  - `interface LoggedBlock { blockId: string; label: string; chips: Chip[]; note?: string }`
  - `interface DayLog { dayKey: string; templateName: string; blocks: LoggedBlock[]; committed: boolean; committedAt: number }`
  - `interface AppState { id: 1; dayRolloverHour: number; lastReportDate: string | null; firstLightShown: boolean; notificationsEnabled: boolean }`
  - `const SEED_TEMPLATES: Template[]` (Standard / Wash / Low Energy Day)

- [ ] **Step 1: Write the failing test `src/domain/chips.test.ts`**

```ts
import { CHIPS } from './chips'
import { SEED_TEMPLATES } from './seed'

test('chip vocabulary is exactly the five fixed descriptors, in order', () => {
  expect(CHIPS).toEqual(['flowed', 'dragged', 'swapped', "didn't start", 'interrupted'])
})

test('seed templates are the three named defaults with ordered blocks', () => {
  expect(SEED_TEMPLATES.map((t) => t.name)).toEqual(['Standard', 'Wash', 'Low Energy Day'])
  const standard = SEED_TEMPLATES[0]
  expect(standard.blocks.map((b) => b.label)).toEqual([
    'Morning wash', 'Deep Work', 'Reset', 'Admin',
  ])
  expect(standard.blocks.every((b) => b.id.length > 0)).toBe(true)
  expect(SEED_TEMPLATES.every((t) => t.archived === false)).toBe(true)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- chips`
Expected: FAIL — cannot resolve `./chips`.

- [ ] **Step 3: Create `src/types.ts`**

```ts
export type Chip = 'flowed' | 'dragged' | 'swapped' | "didn't start" | 'interrupted'

export interface Block { id: string; label: string }

export interface Template {
  id: string
  name: string
  blocks: Block[]
  archived: boolean
}

export interface LoggedBlock {
  blockId: string
  label: string
  chips: Chip[]
  note?: string
}

export interface DayLog {
  dayKey: string          // 'YYYY-MM-DD', primary key
  templateName: string
  blocks: LoggedBlock[]
  committed: boolean
  committedAt: number
}

export interface AppState {
  id: 1                   // singleton row
  dayRolloverHour: number
  lastReportDate: string | null
  firstLightShown: boolean
  notificationsEnabled: boolean
}
```

- [ ] **Step 4: Create `src/domain/chips.ts`**

```ts
import type { Chip } from '../types'

export const CHIPS: readonly Chip[] = [
  'flowed', 'dragged', 'swapped', "didn't start", 'interrupted',
] as const
```

- [ ] **Step 5: Create `src/domain/seed.ts`**

```ts
import type { Template } from '../types'

const block = (label: string): { id: string; label: string } => ({
  id: `${label}-${Math.random().toString(36).slice(2, 9)}`,
  label,
})

export const SEED_TEMPLATES: Template[] = [
  { id: 'seed-standard', name: 'Standard', archived: false,
    blocks: ['Morning wash', 'Deep Work', 'Reset', 'Admin'].map(block) },
  { id: 'seed-wash', name: 'Wash', archived: false,
    blocks: ['Morning wash', 'Tidy one surface', 'Admin'].map(block) },
  { id: 'seed-low', name: 'Low Energy Day', archived: false,
    blocks: ['Morning wash', 'One small thing', 'Rest'].map(block) },
]
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- chips`
Expected: PASS (2 tests).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add domain types, fixed chip vocabulary, seed templates"
```

---

### Task 3: Day-key derivation (day boundary)

**Files:**
- Create: `src/domain/dayKey.ts`
- Test: `src/domain/dayKey.test.ts`

**Interfaces:**
- Produces: `function dayKey(date: Date, rolloverHour: number): string` → `'YYYY-MM-DD'`. Times before `rolloverHour` count as the previous calendar day.

- [ ] **Step 1: Write the failing test `src/domain/dayKey.test.ts`**

```ts
import { dayKey } from './dayKey'

test('after rollover hour, key is that calendar day', () => {
  expect(dayKey(new Date(2026, 6, 9, 9, 0), 4)).toBe('2026-07-09')
})

test('before rollover hour, key rolls back to previous day', () => {
  expect(dayKey(new Date(2026, 6, 9, 2, 30), 4)).toBe('2026-07-08')
})

test('exactly at rollover hour counts as the new day', () => {
  expect(dayKey(new Date(2026, 6, 9, 4, 0), 4)).toBe('2026-07-09')
})

test('pads month and day', () => {
  expect(dayKey(new Date(2026, 0, 5, 12, 0), 4)).toBe('2026-01-05')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- dayKey`
Expected: FAIL — cannot resolve `./dayKey`.

- [ ] **Step 3: Create `src/domain/dayKey.ts`**

```ts
export function dayKey(date: Date, rolloverHour: number): string {
  const shifted = new Date(date.getTime())
  shifted.setHours(shifted.getHours() - rolloverHour)
  const y = shifted.getFullYear()
  const m = String(shifted.getMonth() + 1).padStart(2, '0')
  const d = String(shifted.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- dayKey`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add day-key derivation with configurable rollover hour"
```

---

### Task 4: Day state machine (pure)

**Files:**
- Create: `src/domain/dayState.ts`
- Test: `src/domain/dayState.test.ts`

**Interfaces:**
- Consumes: `DayLog` from `types.ts`.
- Produces:
  - `type DayState = 'SETUP' | 'LIVE'`
  - `function deriveDayState(todayLog: DayLog | undefined): DayState` — LIVE iff a committed log exists for today, else SETUP.
  - `function buildCommit(dayKey: string, template: Template, now: number): DayLog` — snapshots the template's blocks into a committed DayLog with empty chips.

- [ ] **Step 1: Write the failing test `src/domain/dayState.test.ts`**

```ts
import { deriveDayState, buildCommit } from './dayState'
import { SEED_TEMPLATES } from './seed'

test('no log for today → SETUP', () => {
  expect(deriveDayState(undefined)).toBe('SETUP')
})

test('uncommitted log for today → still SETUP (no scar)', () => {
  const log = { dayKey: '2026-07-09', templateName: 'Standard', blocks: [],
    committed: false, committedAt: 0 }
  expect(deriveDayState(log)).toBe('SETUP')
})

test('committed log for today → LIVE', () => {
  const log = buildCommit('2026-07-09', SEED_TEMPLATES[0], 123)
  expect(deriveDayState(log)).toBe('LIVE')
})

test('buildCommit snapshots block labels with empty chips', () => {
  const log = buildCommit('2026-07-09', SEED_TEMPLATES[0], 123)
  expect(log.committed).toBe(true)
  expect(log.committedAt).toBe(123)
  expect(log.templateName).toBe('Standard')
  expect(log.blocks.map((b) => b.label)).toEqual(['Morning wash', 'Deep Work', 'Reset', 'Admin'])
  expect(log.blocks.every((b) => b.chips.length === 0)).toBe(true)
  expect(log.blocks[0].blockId).toBe(SEED_TEMPLATES[0].blocks[0].id)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- dayState`
Expected: FAIL — cannot resolve `./dayState`.

- [ ] **Step 3: Create `src/domain/dayState.ts`**

```ts
import type { DayLog, Template } from '../types'

export type DayState = 'SETUP' | 'LIVE'

export function deriveDayState(todayLog: DayLog | undefined): DayState {
  return todayLog?.committed ? 'LIVE' : 'SETUP'
}

export function buildCommit(dayKey: string, template: Template, now: number): DayLog {
  return {
    dayKey,
    templateName: template.name,
    committed: true,
    committedAt: now,
    blocks: template.blocks.map((b) => ({ blockId: b.id, label: b.label, chips: [] })),
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- dayState`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add pure day state machine (SETUP/LIVE, commit snapshot)"
```

---

### Task 5: Report computation + gating (pure)

**Files:**
- Create: `src/domain/reports.ts`
- Test: `src/domain/reports.test.ts`

**Interfaces:**
- Consumes: `DayLog`, `AppState`.
- Produces:
  - `interface BlockPattern { label: string; modalChip: Chip | null }`
  - `interface Report { kind: 'first-light' | 'weekly'; daysLogged: number; templateCounts: Record<string, number>; patterns: BlockPattern[] }`
  - `function isReportDue(state: AppState, committedCount: number, todayKey: string): 'first-light' | 'weekly' | null`
  - `function computeReport(kind, logs): Report` — logs are the committed DayLogs in the reporting window.
  - `function reportWindow(state: AppState, allLogs: DayLog[]): DayLog[]` — first-light: all committed logs; weekly: committed logs with `dayKey > lastReportDate`.
  - `function daysBetween(aKey: string, bKey: string): number`

- [ ] **Step 1: Write the failing test `src/domain/reports.test.ts`**

```ts
import { isReportDue, computeReport, reportWindow, daysBetween } from './reports'
import type { AppState, DayLog } from '../types'

const base: AppState = { id: 1, dayRolloverHour: 4, lastReportDate: null,
  firstLightShown: false, notificationsEnabled: false }

const log = (dayKey: string, templateName: string,
  blocks: { label: string; chips: string[] }[]): DayLog => ({
  dayKey, templateName, committed: true, committedAt: 0,
  blocks: blocks.map((b, i) => ({ blockId: `${dayKey}-${i}`, label: b.label, chips: b.chips as never })),
})

test('first-light is due exactly at the 3rd committed day, once', () => {
  expect(isReportDue(base, 2, '2026-07-08')).toBe(null)
  expect(isReportDue(base, 3, '2026-07-09')).toBe('first-light')
  const after = { ...base, firstLightShown: true, lastReportDate: '2026-07-09' }
  expect(isReportDue(after, 4, '2026-07-10')).toBe(null)
})

test('weekly is due 7 days after last report', () => {
  const s = { ...base, firstLightShown: true, lastReportDate: '2026-07-09' }
  expect(isReportDue(s, 8, '2026-07-15')).toBe(null)
  expect(isReportDue(s, 9, '2026-07-16')).toBe('weekly')
})

test('daysBetween counts calendar days', () => {
  expect(daysBetween('2026-07-09', '2026-07-16')).toBe(7)
})

test('weekly window excludes days on/before last report', () => {
  const s = { ...base, firstLightShown: true, lastReportDate: '2026-07-09' }
  const logs = [log('2026-07-09', 'Standard', []), log('2026-07-12', 'Wash', [])]
  expect(reportWindow(s, logs).map((l) => l.dayKey)).toEqual(['2026-07-12'])
})

test('computeReport counts templates and finds modal chip per block label', () => {
  const logs = [
    log('2026-07-10', 'Standard', [{ label: 'Deep Work', chips: ['dragged'] }]),
    log('2026-07-11', 'Standard', [{ label: 'Deep Work', chips: ['dragged', 'flowed'] }]),
    log('2026-07-12', 'Wash', [{ label: 'Deep Work', chips: ['flowed'] }]),
  ]
  const r = computeReport('weekly', logs)
  expect(r.daysLogged).toBe(3)
  expect(r.templateCounts).toEqual({ Standard: 2, Wash: 1 })
  expect(r.patterns.find((p) => p.label === 'Deep Work')?.modalChip).toBe('dragged')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- reports`
Expected: FAIL — cannot resolve `./reports`.

- [ ] **Step 3: Create `src/domain/reports.ts`**

```ts
import type { AppState, Chip, DayLog } from '../types'

export interface BlockPattern { label: string; modalChip: Chip | null }
export interface Report {
  kind: 'first-light' | 'weekly'
  daysLogged: number
  templateCounts: Record<string, number>
  patterns: BlockPattern[]
}

export function daysBetween(aKey: string, bKey: string): number {
  const a = new Date(aKey + 'T00:00:00')
  const b = new Date(bKey + 'T00:00:00')
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}

export function isReportDue(
  state: AppState, committedCount: number, todayKey: string,
): 'first-light' | 'weekly' | null {
  if (!state.firstLightShown) {
    return committedCount >= 3 ? 'first-light' : null
  }
  if (state.lastReportDate && daysBetween(state.lastReportDate, todayKey) >= 7) {
    return 'weekly'
  }
  return null
}

export function reportWindow(state: AppState, allLogs: DayLog[]): DayLog[] {
  const committed = allLogs.filter((l) => l.committed)
  if (!state.lastReportDate) return committed
  const cutoff = state.lastReportDate
  return committed.filter((l) => l.dayKey > cutoff)
}

export function computeReport(kind: 'first-light' | 'weekly', logs: DayLog[]): Report {
  const templateCounts: Record<string, number> = {}
  const chipsByLabel = new Map<string, Chip[]>()
  for (const l of logs) {
    templateCounts[l.templateName] = (templateCounts[l.templateName] ?? 0) + 1
    for (const b of l.blocks) {
      const arr = chipsByLabel.get(b.label) ?? []
      arr.push(...b.chips)
      chipsByLabel.set(b.label, arr)
    }
  }
  const patterns: BlockPattern[] = [...chipsByLabel.entries()].map(([label, chips]) => {
    const freq = new Map<Chip, number>()
    for (const c of chips) freq.set(c, (freq.get(c) ?? 0) + 1)
    let modalChip: Chip | null = null
    let best = 0
    for (const [c, n] of freq) if (n > best) { best = n; modalChip = c }
    return { label, modalChip }
  })
  return { kind, daysLogged: logs.length, templateCounts, patterns }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- reports`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add report computation and gating (first-light + weekly)"
```

---

### Task 6: Dexie schema + template store

**Files:**
- Create: `src/db/db.ts`, `src/db/templates.ts`
- Test: `src/db/templates.test.ts`

**Interfaces:**
- Consumes: `Template`, `SEED_TEMPLATES`.
- Produces:
  - `class ShapeDB extends Dexie` with tables `templates`, `dayLogs`, `appState`; exported singleton `db`.
  - `async function ensureSeeded(): Promise<void>` — seeds the three templates only if the table is empty.
  - `async function listTemplates(): Promise<Template[]>` — non-archived, stable order.
  - `async function saveTemplate(t: Template): Promise<void>`
  - `async function deleteTemplate(id: string): Promise<void>` (hard delete)

- [ ] **Step 1: Write the failing test `src/db/templates.test.ts`**

```ts
import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { ensureSeeded, listTemplates, saveTemplate } from './templates'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

test('ensureSeeded plants exactly the three defaults once', async () => {
  await ensureSeeded()
  await ensureSeeded()
  const names = (await listTemplates()).map((t) => t.name)
  expect(names).toEqual(['Standard', 'Wash', 'Low Energy Day'])
})

test('saveTemplate upserts and listTemplates hides archived', async () => {
  await ensureSeeded()
  const [first] = await listTemplates()
  await saveTemplate({ ...first, name: 'Renamed' })
  await saveTemplate({ ...first, id: 'x', name: 'Gone', archived: true })
  const names = (await listTemplates()).map((t) => t.name)
  expect(names).toContain('Renamed')
  expect(names).not.toContain('Gone')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- templates`
Expected: FAIL — cannot resolve `./db`.

- [ ] **Step 3: Create `src/db/db.ts`**

```ts
import Dexie, { type Table } from 'dexie'
import type { AppState, DayLog, Template } from '../types'

export class ShapeDB extends Dexie {
  templates!: Table<Template, string>
  dayLogs!: Table<DayLog, string>
  appState!: Table<AppState, number>

  constructor() {
    super('shape')
    this.version(1).stores({
      templates: 'id, name, archived',
      dayLogs: 'dayKey, committed',
      appState: 'id',
    })
  }
}

export const db = new ShapeDB()
```

- [ ] **Step 4: Create `src/db/templates.ts`**

```ts
import type { Template } from '../types'
import { SEED_TEMPLATES } from '../domain/seed'
import { db } from './db'

export async function ensureSeeded(): Promise<void> {
  const count = await db.templates.count()
  if (count === 0) await db.templates.bulkAdd(SEED_TEMPLATES)
}

export async function listTemplates(): Promise<Template[]> {
  const all = await db.templates.toArray()
  return all.filter((t) => !t.archived)
}

export async function saveTemplate(t: Template): Promise<void> {
  await db.templates.put(t)
}

export async function deleteTemplate(id: string): Promise<void> {
  await db.templates.delete(id)
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- templates`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add Dexie schema and template store with idempotent seeding"
```

---

### Task 7: DayLog store (commit + chip logging + snapshot integrity)

**Files:**
- Create: `src/db/dayLogs.ts`
- Test: `src/db/dayLogs.test.ts`

**Interfaces:**
- Consumes: `DayLog`, `Chip`, `buildCommit`, `saveTemplate`/`listTemplates`.
- Produces:
  - `async function getDayLog(dayKey: string): Promise<DayLog | undefined>`
  - `async function commitDay(dayKey, template, now): Promise<DayLog>` — refuses to overwrite an already-committed day (throws `Error('already committed')`).
  - `async function setBlockChips(dayKey, blockId, chips: Chip[], note?: string): Promise<void>` — only mutates chips/note on a committed log.
  - `async function committedCount(): Promise<number>`
  - `async function allDayLogs(): Promise<DayLog[]>`

- [ ] **Step 1: Write the failing test `src/db/dayLogs.test.ts`**

```ts
import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { commitDay, getDayLog, setBlockChips, committedCount, allDayLogs } from './dayLogs'
import { SEED_TEMPLATES } from '../domain/seed'

beforeEach(async () => { await db.delete(); await db.open() })

test('commitDay stores a committed snapshot; re-commit is refused', async () => {
  await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  const log = await getDayLog('2026-07-09')
  expect(log?.committed).toBe(true)
  expect(log?.blocks.map((b) => b.label)).toEqual(['Morning wash', 'Deep Work', 'Reset', 'Admin'])
  await expect(commitDay('2026-07-09', SEED_TEMPLATES[1], 2)).rejects.toThrow('already committed')
})

test('setBlockChips updates only the targeted block', async () => {
  const committed = await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  const target = committed.blocks[1].blockId
  await setBlockChips('2026-07-09', target, ['dragged'], 'noisy room')
  const log = await getDayLog('2026-07-09')
  expect(log?.blocks[1].chips).toEqual(['dragged'])
  expect(log?.blocks[1].note).toBe('noisy room')
  expect(log?.blocks[0].chips).toEqual([])
})

test('editing a template later does NOT mutate a past committed day (snapshot)', async () => {
  // Commit today against the seeded Standard template, then persist a real
  // structural edit to that template through the store. The committed day
  // must retain its original block labels — proving the snapshot is a copy.
  const { saveTemplate } = await import('./templates')
  const edited = { ...SEED_TEMPLATES[0],
    blocks: SEED_TEMPLATES[0].blocks.map((b, i) =>
      i === 0 ? { ...b, label: 'CHANGED' } : b) }
  await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  await saveTemplate(edited)
  const log = await getDayLog('2026-07-09')
  expect(log?.blocks[0].label).toBe('Morning wash')
})

test('committedCount counts only committed days', async () => {
  await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  await commitDay('2026-07-10', SEED_TEMPLATES[1], 1)
  expect(await committedCount()).toBe(2)
  expect((await allDayLogs()).length).toBe(2)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- dayLogs`
Expected: FAIL — cannot resolve `./dayLogs`.

- [ ] **Step 3: Create `src/db/dayLogs.ts`**

```ts
import type { Chip, DayLog, Template } from '../types'
import { buildCommit } from '../domain/dayState'
import { db } from './db'

export async function getDayLog(dayKey: string): Promise<DayLog | undefined> {
  return db.dayLogs.get(dayKey)
}

export async function commitDay(dayKey: string, template: Template, now: number): Promise<DayLog> {
  const existing = await db.dayLogs.get(dayKey)
  if (existing?.committed) throw new Error('already committed')
  const log = buildCommit(dayKey, template, now)
  await db.dayLogs.put(log)
  return log
}

export async function setBlockChips(
  dayKey: string, blockId: string, chips: Chip[], note?: string,
): Promise<void> {
  const log = await db.dayLogs.get(dayKey)
  if (!log || !log.committed) throw new Error('no committed day to log')
  log.blocks = log.blocks.map((b) =>
    b.blockId === blockId ? { ...b, chips, note } : b)
  await db.dayLogs.put(log)
}

export async function committedCount(): Promise<number> {
  return db.dayLogs.filter((l) => l.committed).count()
}

export async function allDayLogs(): Promise<DayLog[]> {
  return db.dayLogs.toArray()
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- dayLogs`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add DayLog store with commit lock and snapshot logging"
```

---

### Task 8: AppState store

**Files:**
- Create: `src/db/appState.ts`
- Test: `src/db/appState.test.ts`

**Interfaces:**
- Consumes: `AppState`.
- Produces:
  - `const DEFAULT_APP_STATE: AppState` (`dayRolloverHour: 4`, `lastReportDate: null`, `firstLightShown: false`, `notificationsEnabled: false`)
  - `async function getAppState(): Promise<AppState>` — returns the singleton, creating defaults if absent.
  - `async function patchAppState(patch: Partial<AppState>): Promise<AppState>`

- [ ] **Step 1: Write the failing test `src/db/appState.test.ts`**

```ts
import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { getAppState, patchAppState, DEFAULT_APP_STATE } from './appState'

beforeEach(async () => { await db.delete(); await db.open() })

test('getAppState returns defaults on first run', async () => {
  expect(await getAppState()).toEqual(DEFAULT_APP_STATE)
})

test('patchAppState merges and persists', async () => {
  await patchAppState({ firstLightShown: true, lastReportDate: '2026-07-09' })
  const s = await getAppState()
  expect(s.firstLightShown).toBe(true)
  expect(s.lastReportDate).toBe('2026-07-09')
  expect(s.dayRolloverHour).toBe(4)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- appState`
Expected: FAIL — cannot resolve `./appState`.

- [ ] **Step 3: Create `src/db/appState.ts`**

```ts
import type { AppState } from '../types'
import { db } from './db'

export const DEFAULT_APP_STATE: AppState = {
  id: 1, dayRolloverHour: 4, lastReportDate: null,
  firstLightShown: false, notificationsEnabled: false,
}

export async function getAppState(): Promise<AppState> {
  const existing = await db.appState.get(1)
  if (existing) return existing
  await db.appState.put(DEFAULT_APP_STATE)
  return DEFAULT_APP_STATE
}

export async function patchAppState(patch: Partial<AppState>): Promise<AppState> {
  const current = await getAppState()
  const next = { ...current, ...patch, id: 1 as const }
  await db.appState.put(next)
  return next
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- appState`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add singleton AppState store with defaults"
```

---

### Task 9: Export / import (round-trip + validation)

**Files:**
- Create: `src/db/transfer.ts`
- Test: `src/db/transfer.test.ts`

**Interfaces:**
- Consumes: all three stores.
- Produces:
  - `interface Backup { version: 1; templates: Template[]; dayLogs: DayLog[]; appState: AppState }`
  - `async function exportData(): Promise<Backup>`
  - `function isBackup(x: unknown): x is Backup` — shape validation.
  - `async function importData(raw: unknown): Promise<void>` — throws `Error('invalid backup')` on bad shape; otherwise replaces all three tables.

- [ ] **Step 1: Write the failing test `src/db/transfer.test.ts`**

```ts
import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { ensureSeeded } from './templates'
import { commitDay } from './dayLogs'
import { patchAppState } from './appState'
import { exportData, importData, isBackup } from './transfer'
import { SEED_TEMPLATES } from '../domain/seed'

beforeEach(async () => { await db.delete(); await db.open() })

test('export then import round-trips losslessly', async () => {
  await ensureSeeded()
  await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  await patchAppState({ firstLightShown: true })
  const backup = await exportData()

  await db.delete(); await db.open()
  await importData(backup)

  const restored = await exportData()
  expect(restored).toEqual(backup)
})

test('isBackup rejects malformed input', () => {
  expect(isBackup({ version: 1, templates: [], dayLogs: [], appState: {} })).toBe(false)
  expect(isBackup(null)).toBe(false)
  expect(isBackup('nope')).toBe(false)
})

test('importData throws on invalid backup', async () => {
  await expect(importData({ nope: true })).rejects.toThrow('invalid backup')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- transfer`
Expected: FAIL — cannot resolve `./transfer`.

- [ ] **Step 3: Create `src/db/transfer.ts`**

```ts
import type { AppState, DayLog, Template } from '../types'
import { db } from './db'

export interface Backup {
  version: 1
  templates: Template[]
  dayLogs: DayLog[]
  appState: AppState
}

export async function exportData(): Promise<Backup> {
  return {
    version: 1,
    templates: await db.templates.toArray(),
    dayLogs: await db.dayLogs.toArray(),
    appState: (await db.appState.get(1)) ?? {
      id: 1, dayRolloverHour: 4, lastReportDate: null,
      firstLightShown: false, notificationsEnabled: false,
    },
  }
}

export function isBackup(x: unknown): x is Backup {
  if (typeof x !== 'object' || x === null) return false
  const b = x as Record<string, unknown>
  const s = b.appState as Record<string, unknown> | undefined
  return (
    b.version === 1 &&
    Array.isArray(b.templates) &&
    Array.isArray(b.dayLogs) &&
    typeof s === 'object' && s !== null &&
    typeof s.dayRolloverHour === 'number' &&
    typeof s.firstLightShown === 'boolean'
  )
}

export async function importData(raw: unknown): Promise<void> {
  if (!isBackup(raw)) throw new Error('invalid backup')
  await db.transaction('rw', db.templates, db.dayLogs, db.appState, async () => {
    await db.templates.clear()
    await db.dayLogs.clear()
    await db.appState.clear()
    await db.templates.bulkPut(raw.templates)
    await db.dayLogs.bulkPut(raw.dayLogs)
    await db.appState.put({ ...raw.appState, id: 1 })
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- transfer`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add validated export/import backup round-trip"
```

---

### Task 10: `useAppData` hook (binds stores + state machine to React)

**Files:**
- Create: `src/hooks/useAppData.ts`
- Test: `src/hooks/useAppData.test.tsx`

**Interfaces:**
- Consumes: all stores + `deriveDayState`, `isReportDue`, `reportWindow`, `computeReport`, `dayKey`.
- Produces a hook returning:
  ```ts
  interface AppData {
    loading: boolean
    dayState: 'SETUP' | 'LIVE'
    templates: Template[]
    todayLog: DayLog | undefined
    dueReport: Report | null              // non-null only on a report day, pre-commit
    commit: (template: Template) => Promise<void>
    logBlock: (blockId: string, chips: Chip[], note?: string) => Promise<void>
    saveTemplate: (t: Template) => Promise<void>
    removeTemplate: (id: string) => Promise<void>
    dismissReport: () => void             // marks report seen, updates appState
    refresh: () => Promise<void>
    appState: AppState
    patchState: (p: Partial<AppState>) => Promise<void>
  }
  function useAppData(now?: () => Date): AppData
  ```
  `now` is injectable for tests (defaults to `() => new Date()`).

- [ ] **Step 1: Write the failing test `src/hooks/useAppData.test.tsx`**

```tsx
import { beforeEach, expect, test } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { db } from '../db/db'
import { useAppData } from './useAppData'

beforeEach(async () => { await db.delete(); await db.open() })

const fixedNow = () => new Date(2026, 6, 9, 9, 0)

test('loads seeded templates and starts in SETUP', async () => {
  const { result } = renderHook(() => useAppData(fixedNow))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.templates.map((t) => t.name)).toEqual(['Standard', 'Wash', 'Low Energy Day'])
  expect(result.current.dayState).toBe('SETUP')
})

test('commit moves to LIVE and logBlock records chips', async () => {
  const { result } = renderHook(() => useAppData(fixedNow))
  await waitFor(() => expect(result.current.loading).toBe(false))

  await act(async () => { await result.current.commit(result.current.templates[0]) })
  expect(result.current.dayState).toBe('LIVE')

  const blockId = result.current.todayLog!.blocks[1].blockId
  await act(async () => { await result.current.logBlock(blockId, ['flowed']) })
  expect(result.current.todayLog!.blocks[1].chips).toEqual(['flowed'])
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- useAppData`
Expected: FAIL — cannot resolve `./useAppData`.

- [ ] **Step 3: Create `src/hooks/useAppData.ts`**

```ts
import { useCallback, useEffect, useState } from 'react'
import type { AppState, Chip, DayLog, Template } from '../types'
import { dayKey } from '../domain/dayKey'
import { deriveDayState, type DayState } from '../domain/dayState'
import { computeReport, isReportDue, reportWindow, type Report } from '../domain/reports'
import { ensureSeeded, listTemplates, saveTemplate as saveT, deleteTemplate } from '../db/templates'
import { getDayLog, commitDay, setBlockChips, committedCount, allDayLogs } from '../db/dayLogs'
import { getAppState, patchAppState } from '../db/appState'

export function useAppData(now: () => Date = () => new Date()) {
  const [loading, setLoading] = useState(true)
  const [templates, setTemplates] = useState<Template[]>([])
  const [todayLog, setTodayLog] = useState<DayLog | undefined>(undefined)
  const [appState, setAppState] = useState<AppState | null>(null)
  const [dueReport, setDueReport] = useState<Report | null>(null)

  const load = useCallback(async () => {
    await ensureSeeded()
    const state = await getAppState()
    const key = dayKey(now(), state.dayRolloverHour)
    const log = await getDayLog(key)
    const count = await committedCount()
    const due = isReportDue(state, count, key)
    if (due && !log?.committed) {
      const window = reportWindow(state, await allDayLogs())
      setDueReport(computeReport(due, window))
    } else {
      setDueReport(null)
    }
    setTemplates(await listTemplates())
    setTodayLog(log)
    setAppState(state)
    setLoading(false)
  }, [now])

  useEffect(() => { void load() }, [load])

  const commit = useCallback(async (template: Template) => {
    const state = await getAppState()
    const key = dayKey(now(), state.dayRolloverHour)
    await commitDay(key, template, now().getTime())
    await load()
  }, [load, now])

  const logBlock = useCallback(async (blockId: string, chips: Chip[], note?: string) => {
    const state = await getAppState()
    const key = dayKey(now(), state.dayRolloverHour)
    await setBlockChips(key, blockId, chips, note)
    setTodayLog(await getDayLog(key))
  }, [now])

  const dismissReport = useCallback(async () => {
    if (!dueReport || !appState) return
    const key = dayKey(now(), appState.dayRolloverHour)
    await patchAppState({ firstLightShown: true, lastReportDate: key })
    setDueReport(null)
    await load()
  }, [dueReport, appState, now, load])

  const saveTemplate = useCallback(async (t: Template) => { await saveT(t); await load() }, [load])
  const removeTemplate = useCallback(async (id: string) => { await deleteTemplate(id); await load() }, [load])
  const patchState = useCallback(async (p: Partial<AppState>) => { await patchAppState(p); await load() }, [load])

  const dayState: DayState = deriveDayState(todayLog)

  return {
    loading, dayState, templates, todayLog, dueReport,
    appState: appState ?? { id: 1 as const, dayRolloverHour: 4, lastReportDate: null,
      firstLightShown: false, notificationsEnabled: false },
    commit, logBlock, saveTemplate, removeTemplate, dismissReport,
    patchState, refresh: load,
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- useAppData`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add useAppData hook binding stores and state machine to React"
```

---

### Task 11: ChipSheet component

**Files:**
- Create: `src/components/ChipSheet.tsx`
- Test: `src/components/ChipSheet.test.tsx`

**Interfaces:**
- Consumes: `CHIPS`, `LoggedBlock`.
- Produces: `function ChipSheet({ block, onSave }: { block: LoggedBlock; onSave: (chips: Chip[], note?: string) => void }): JSX.Element`. Renders all five chips as toggles (pre-selected from `block.chips`), a collapsed "+ add a word" that reveals a text input, and a Save button. Renders **no counts**.

- [ ] **Step 1: Write the failing test `src/components/ChipSheet.test.tsx`**

```tsx
import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChipSheet } from './ChipSheet'

const block = { blockId: 'b1', label: 'Deep Work', chips: [] as never[] }

test('toggles chips and saves selection', async () => {
  const onSave = vi.fn()
  render(<ChipSheet block={block} onSave={onSave} />)
  await userEvent.click(screen.getByRole('button', { name: 'dragged' }))
  await userEvent.click(screen.getByRole('button', { name: 'swapped' }))
  await userEvent.click(screen.getByRole('button', { name: 'swapped' })) // toggle off
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  expect(onSave).toHaveBeenCalledWith(['dragged'], undefined)
})

test('optional note is revealed and submitted', async () => {
  const onSave = vi.fn()
  render(<ChipSheet block={block} onSave={onSave} />)
  await userEvent.click(screen.getByRole('button', { name: /add a word/i }))
  await userEvent.type(screen.getByRole('textbox'), 'noisy')
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  expect(onSave).toHaveBeenCalledWith([], 'noisy')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- ChipSheet`
Expected: FAIL — cannot resolve `./ChipSheet`.

- [ ] **Step 3: Create `src/components/ChipSheet.tsx`**

```tsx
import { useState } from 'react'
import type { Chip, LoggedBlock } from '../types'
import { CHIPS } from '../domain/chips'

export function ChipSheet(
  { block, onSave }: { block: LoggedBlock; onSave: (chips: Chip[], note?: string) => void },
) {
  const [selected, setSelected] = useState<Chip[]>(block.chips)
  const [noteOpen, setNoteOpen] = useState(Boolean(block.note))
  const [note, setNote] = useState(block.note ?? '')

  const toggle = (chip: Chip) =>
    setSelected((s) => (s.includes(chip) ? s.filter((c) => c !== chip) : [...s, chip]))

  return (
    <div>
      <h2>{block.label}</h2>
      <div>
        {CHIPS.map((chip) => (
          <button key={chip} aria-pressed={selected.includes(chip)} onClick={() => toggle(chip)}>
            {chip}
          </button>
        ))}
      </div>
      {noteOpen ? (
        <input aria-label="note" value={note} onChange={(e) => setNote(e.target.value)} />
      ) : (
        <button onClick={() => setNoteOpen(true)}>+ add a word</button>
      )}
      <button onClick={() => onSave(selected, note.trim() ? note.trim() : undefined)}>
        Save
      </button>
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- ChipSheet`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add ChipSheet descriptor logging component"
```

---

### Task 12: TemplatePicker component (swipe)

**Files:**
- Create: `src/components/TemplatePicker.tsx`
- Test: `src/components/TemplatePicker.test.tsx`

**Interfaces:**
- Consumes: `Template`.
- Produces: `function TemplatePicker({ templates, onCommit }: { templates: Template[]; onCommit: (t: Template) => void }): JSX.Element`. A horizontal scroll-snap row of cards, each listing the template's ordered blocks (numbered), plus a `use this shape today` button per card that calls `onCommit`.

- [ ] **Step 1: Write the failing test `src/components/TemplatePicker.test.tsx`**

```tsx
import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TemplatePicker } from './TemplatePicker'
import { SEED_TEMPLATES } from '../domain/seed'

test('shows each template with numbered ordered blocks', () => {
  render(<TemplatePicker templates={SEED_TEMPLATES} onCommit={() => {}} />)
  expect(screen.getByText('Standard')).toBeInTheDocument()
  expect(screen.getByText('Low Energy Day')).toBeInTheDocument()
  expect(screen.getAllByText(/1\.\s*Morning wash/).length).toBeGreaterThan(0)
})

test('commit button uses exact copy and passes the template', async () => {
  const onCommit = vi.fn()
  render(<TemplatePicker templates={SEED_TEMPLATES} onCommit={onCommit} />)
  const buttons = screen.getAllByRole('button', { name: 'use this shape today' })
  await userEvent.click(buttons[0])
  expect(onCommit).toHaveBeenCalledWith(SEED_TEMPLATES[0])
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- TemplatePicker`
Expected: FAIL — cannot resolve `./TemplatePicker`.

- [ ] **Step 3: Create `src/components/TemplatePicker.tsx`**

```tsx
import type { Template } from '../types'

export function TemplatePicker(
  { templates, onCommit }: { templates: Template[]; onCommit: (t: Template) => void },
) {
  return (
    <div style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory' }}>
      {templates.map((t) => (
        <section
          key={t.id}
          style={{ flex: '0 0 100%', scrollSnapAlign: 'center', padding: '1rem' }}
        >
          <h2>{t.name}</h2>
          <ol>
            {t.blocks.map((b, i) => (
              <li key={b.id}>{i + 1}. {b.label}</li>
            ))}
          </ol>
          <button onClick={() => onCommit(t)}>use this shape today</button>
        </section>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- TemplatePicker`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add swipeable TemplatePicker with commit copy"
```

---

### Task 13: TemplateEditor component

**Files:**
- Create: `src/components/TemplateEditor.tsx`
- Test: `src/components/TemplateEditor.test.tsx`

**Interfaces:**
- Consumes: `Template`, `Block`.
- Produces: `function TemplateEditor({ template, onChange }: { template: Template; onChange: (t: Template) => void }): JSX.Element`. Supports renaming the template, renaming a block, adding a block, removing a block, and moving a block up/down. Every mutation calls `onChange` with the new template object (immutably). New block ids use a passed-in `makeId` prop defaulting to a timestamp+counter generator (injectable for deterministic tests).

- [ ] **Step 1: Write the failing test `src/components/TemplateEditor.test.tsx`**

```tsx
import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TemplateEditor } from './TemplateEditor'
import type { Template } from '../types'

const tmpl: Template = { id: 't1', name: 'Standard', archived: false,
  blocks: [{ id: 'a', label: 'Morning wash' }, { id: 'b', label: 'Deep Work' }] }

test('adds a block using injected id generator', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'new1'} />)
  await userEvent.click(screen.getByRole('button', { name: /add block/i }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [...tmpl.blocks, { id: 'new1', label: '' }],
  }))
})

test('moves a block up', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'x'} />)
  await userEvent.click(screen.getByRole('button', { name: 'move Deep Work up' }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [{ id: 'b', label: 'Deep Work' }, { id: 'a', label: 'Morning wash' }],
  }))
})

test('removes a block', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'x'} />)
  await userEvent.click(screen.getByRole('button', { name: 'remove Morning wash' }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [{ id: 'b', label: 'Deep Work' }],
  }))
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- TemplateEditor`
Expected: FAIL — cannot resolve `./TemplateEditor`.

- [ ] **Step 3: Create `src/components/TemplateEditor.tsx`**

```tsx
import type { Block, Template } from '../types'

let counter = 0
const defaultMakeId = () => `blk-${counter++}-${performance.now().toString(36)}`

export function TemplateEditor(
  { template, onChange, makeId = defaultMakeId }:
  { template: Template; onChange: (t: Template) => void; makeId?: () => string },
) {
  const setBlocks = (blocks: Block[]) => onChange({ ...template, blocks })

  const renameBlock = (id: string, label: string) =>
    setBlocks(template.blocks.map((b) => (b.id === id ? { ...b, label } : b)))
  const addBlock = () => setBlocks([...template.blocks, { id: makeId(), label: '' }])
  const removeBlock = (id: string) => setBlocks(template.blocks.filter((b) => b.id !== id))
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= template.blocks.length) return
    const next = [...template.blocks]
    ;[next[i], next[j]] = [next[j], next[i]]
    setBlocks(next)
  }

  return (
    <div>
      <input
        aria-label="template name" value={template.name}
        onChange={(e) => onChange({ ...template, name: e.target.value })}
      />
      <ol>
        {template.blocks.map((b, i) => (
          <li key={b.id}>
            <input
              aria-label={`label ${b.id}`} value={b.label}
              onChange={(e) => renameBlock(b.id, e.target.value)}
            />
            <button aria-label={`move ${b.label} up`} onClick={() => move(i, -1)}>↑</button>
            <button aria-label={`move ${b.label} down`} onClick={() => move(i, 1)}>↓</button>
            <button aria-label={`remove ${b.label}`} onClick={() => removeBlock(b.id)}>✕</button>
          </li>
        ))}
      </ol>
      <button onClick={addBlock}>add block</button>
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- TemplateEditor`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add TemplateEditor for structural edits"
```

---

### Task 14: ReportScreen component

**Files:**
- Create: `src/screens/ReportScreen.tsx`
- Test: `src/screens/ReportScreen.test.tsx`

**Interfaces:**
- Consumes: `Report`.
- Produces: `function ReportScreen({ report, onContinue }: { report: Report; onContinue: () => void }): JSX.Element`. Renders the light-counts + patterns view and a single "start today" button. Header reads `First light` for `first-light` and `This week` for `weekly`.

- [ ] **Step 1: Write the failing test `src/screens/ReportScreen.test.tsx`**

```tsx
import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReportScreen } from './ReportScreen'
import type { Report } from '../domain/reports'

const report: Report = {
  kind: 'weekly', daysLogged: 5,
  templateCounts: { Standard: 4, Wash: 2, 'Low Energy Day': 1 },
  patterns: [{ label: 'Deep Work', modalChip: 'dragged' }, { label: 'Morning wash', modalChip: 'flowed' }],
}

test('renders counts and patterns with weekly header', () => {
  render(<ReportScreen report={report} onContinue={() => {}} />)
  expect(screen.getByText('This week')).toBeInTheDocument()
  expect(screen.getByText(/5 of 7 days logged/)).toBeInTheDocument()
  expect(screen.getByText(/Standard ×4/)).toBeInTheDocument()
  expect(screen.getByText(/Deep Work: mostly dragged/)).toBeInTheDocument()
})

test('first-light header and continue button', async () => {
  const onContinue = vi.fn()
  render(<ReportScreen report={{ ...report, kind: 'first-light' }} onContinue={onContinue} />)
  expect(screen.getByText('First light')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /start today/i }))
  expect(onContinue).toHaveBeenCalled()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- ReportScreen`
Expected: FAIL — cannot resolve `./ReportScreen`.

- [ ] **Step 3: Create `src/screens/ReportScreen.tsx`**

```tsx
import type { Report } from '../domain/reports'

export function ReportScreen(
  { report, onContinue }: { report: Report; onContinue: () => void },
) {
  const header = report.kind === 'first-light' ? 'First light' : 'This week'
  const counts = Object.entries(report.templateCounts)
    .map(([name, n]) => `${name} ×${n}`).join(', ')

  return (
    <main style={{ padding: '1.5rem' }}>
      <h1>{header}</h1>
      <p>{report.daysLogged} of 7 days logged</p>
      {counts && <p>{counts}</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {report.patterns
          .filter((p) => p.modalChip)
          .map((p) => <li key={p.label}>{p.label}: mostly {p.modalChip}</li>)}
      </ul>
      <button onClick={onContinue}>start today</button>
    </main>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- ReportScreen`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add ReportScreen (the sole aggregate surface)"
```

---

### Task 15: LiveScreen component

**Files:**
- Create: `src/screens/LiveScreen.tsx`
- Test: `src/screens/LiveScreen.test.tsx`

**Interfaces:**
- Consumes: `DayLog`, `Chip`, `ChipSheet`.
- Produces: `function LiveScreen({ log, onLog }: { log: DayLog; onLog: (blockId: string, chips: Chip[], note?: string) => void }): JSX.Element`. Lists today's ordered blocks; tapping one opens its `ChipSheet`; saving calls `onLog` and closes the sheet. Renders no counts or progress.

- [ ] **Step 1: Write the failing test `src/screens/LiveScreen.test.tsx`**

```tsx
import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LiveScreen } from './LiveScreen'
import type { DayLog } from '../types'

const log: DayLog = {
  dayKey: '2026-07-09', templateName: 'Standard', committed: true, committedAt: 1,
  blocks: [
    { blockId: 'a', label: 'Morning wash', chips: [] },
    { blockId: 'b', label: 'Deep Work', chips: [] },
  ],
}

test('opens a block sheet and forwards the logged chips', async () => {
  const onLog = vi.fn()
  render(<LiveScreen log={log} onLog={onLog} />)
  await userEvent.click(screen.getByRole('button', { name: /Deep Work/ }))
  await userEvent.click(screen.getByRole('button', { name: 'flowed' }))
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  expect(onLog).toHaveBeenCalledWith('b', ['flowed'], undefined)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- LiveScreen`
Expected: FAIL — cannot resolve `./LiveScreen`.

- [ ] **Step 3: Create `src/screens/LiveScreen.tsx`**

```tsx
import { useState } from 'react'
import type { Chip, DayLog } from '../types'
import { ChipSheet } from '../components/ChipSheet'

export function LiveScreen(
  { log, onLog }: { log: DayLog; onLog: (blockId: string, chips: Chip[], note?: string) => void },
) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = log.blocks.find((b) => b.blockId === openId)

  if (open) {
    return (
      <main style={{ padding: '1.5rem' }}>
        <ChipSheet
          block={open}
          onSave={(chips, note) => { onLog(open.blockId, chips, note); setOpenId(null) }}
        />
      </main>
    )
  }

  return (
    <main style={{ padding: '1.5rem' }}>
      <h1>{log.templateName}</h1>
      <ol>
        {log.blocks.map((b) => (
          <li key={b.blockId}>
            <button onClick={() => setOpenId(b.blockId)}>{b.label}</button>
          </li>
        ))}
      </ol>
    </main>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- LiveScreen`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add LiveScreen block logging"
```

---

### Task 16: SetupScreen component

**Files:**
- Create: `src/screens/SetupScreen.tsx`
- Test: `src/screens/SetupScreen.test.tsx`

**Interfaces:**
- Consumes: `Template`, `TemplatePicker`, `TemplateEditor`.
- Produces: `function SetupScreen({ templates, onCommit, onSaveTemplate }: { templates: Template[]; onCommit: (t: Template) => void; onSaveTemplate: (t: Template) => void }): JSX.Element`. Shows `TemplatePicker` by default; an `Edit` toggle switches to a `TemplateEditor` for the selected template whose changes flow to `onSaveTemplate`. Editing is available here (SETUP) — the screen never renders during LIVE.

- [ ] **Step 1: Write the failing test `src/screens/SetupScreen.test.tsx`**

```tsx
import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SetupScreen } from './SetupScreen'
import { SEED_TEMPLATES } from '../domain/seed'

test('commits the chosen template from the picker', async () => {
  const onCommit = vi.fn()
  render(<SetupScreen templates={SEED_TEMPLATES} onCommit={onCommit} onSaveTemplate={() => {}} />)
  await userEvent.click(screen.getAllByRole('button', { name: 'use this shape today' })[0])
  expect(onCommit).toHaveBeenCalledWith(SEED_TEMPLATES[0])
})

test('Edit toggle reveals the template editor', async () => {
  render(<SetupScreen templates={SEED_TEMPLATES} onCommit={() => {}} onSaveTemplate={() => {}} />)
  await userEvent.click(screen.getByRole('button', { name: /edit/i }))
  expect(screen.getByLabelText('template name')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- SetupScreen`
Expected: FAIL — cannot resolve `./SetupScreen`.

- [ ] **Step 3: Create `src/screens/SetupScreen.tsx`**

```tsx
import { useState } from 'react'
import type { Template } from '../types'
import { TemplatePicker } from '../components/TemplatePicker'
import { TemplateEditor } from '../components/TemplateEditor'

export function SetupScreen(
  { templates, onCommit, onSaveTemplate }:
  { templates: Template[]; onCommit: (t: Template) => void; onSaveTemplate: (t: Template) => void },
) {
  const [editing, setEditing] = useState<Template | null>(null)

  if (editing) {
    return (
      <main style={{ padding: '1.5rem' }}>
        <TemplateEditor template={editing} onChange={setEditing} />
        <button onClick={() => { onSaveTemplate(editing); setEditing(null) }}>done</button>
      </main>
    )
  }

  return (
    <main style={{ padding: '1.5rem' }}>
      <TemplatePicker templates={templates} onCommit={onCommit} />
      <button onClick={() => setEditing(templates[0])}>edit</button>
    </main>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- SetupScreen`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add SetupScreen (picker + editor)"
```

---

### Task 17: SettingsScreen + export/import wiring

**Files:**
- Create: `src/screens/SettingsScreen.tsx`
- Test: `src/screens/SettingsScreen.test.tsx`

**Interfaces:**
- Consumes: `AppState`, `exportData`, `importData`.
- Produces: `function SettingsScreen({ appState, onPatch, onExport, onImport }: { appState: AppState; onPatch: (p: Partial<AppState>) => void; onExport: () => void; onImport: (file: File) => void }): JSX.Element`. Rollover-hour number input, notifications toggle (Phase 2 stub, disabled), Export button, Import file input. Renders no stats. Import shows a confirm warning text.

- [ ] **Step 1: Write the failing test `src/screens/SettingsScreen.test.tsx`**

```tsx
import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsScreen } from './SettingsScreen'
import type { AppState } from '../types'

const appState: AppState = { id: 1, dayRolloverHour: 4, lastReportDate: null,
  firstLightShown: false, notificationsEnabled: false }

test('changing rollover hour patches state', async () => {
  const onPatch = vi.fn()
  render(<SettingsScreen appState={appState} onPatch={onPatch}
    onExport={() => {}} onImport={() => {}} />)
  const input = screen.getByLabelText(/rollover hour/i)
  await userEvent.clear(input)
  await userEvent.type(input, '6')
  expect(onPatch).toHaveBeenCalledWith({ dayRolloverHour: 6 })
})

test('export button triggers export; warning text is shown', async () => {
  const onExport = vi.fn()
  render(<SettingsScreen appState={appState} onPatch={() => {}}
    onExport={onExport} onImport={() => {}} />)
  await userEvent.click(screen.getByRole('button', { name: /export/i }))
  expect(onExport).toHaveBeenCalled()
  expect(screen.getByText(/import replaces all data/i)).toBeInTheDocument()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- SettingsScreen`
Expected: FAIL — cannot resolve `./SettingsScreen`.

- [ ] **Step 3: Create `src/screens/SettingsScreen.tsx`**

```tsx
import type { AppState } from '../types'

export function SettingsScreen(
  { appState, onPatch, onExport, onImport }:
  { appState: AppState; onPatch: (p: Partial<AppState>) => void;
    onExport: () => void; onImport: (file: File) => void },
) {
  return (
    <main style={{ padding: '1.5rem' }}>
      <h1>Settings</h1>
      <label>
        Rollover hour
        <input
          type="number" min={0} max={23} value={appState.dayRolloverHour}
          onChange={(e) => onPatch({ dayRolloverHour: Number(e.target.value) })}
        />
      </label>
      <label>
        Daily reminder (coming soon)
        <input type="checkbox" disabled checked={appState.notificationsEnabled} readOnly />
      </label>
      <button onClick={onExport}>Export my data</button>
      <label>
        Import
        <input
          type="file" accept="application/json"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f) }}
        />
      </label>
      <p>Import replaces all data — export a backup first.</p>
    </main>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- SettingsScreen`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add SettingsScreen with export/import and rollover control"
```

---

### Task 18: App router wiring + error boundary + smoke test

**Files:**
- Modify: `src/App.tsx`
- Create: `src/components/ErrorFallback.tsx`
- Test: `src/App.test.tsx` (replace the Task 1 placeholder test)

**Interfaces:**
- Consumes: `useAppData`, all screens, `exportData`, `importData`.
- Produces: `App` that renders — in priority order — a loading state, then `ReportScreen` if `dueReport`, then `LiveScreen` if `dayState === 'LIVE'`, else `SetupScreen`. A small persistent affordance opens `SettingsScreen`. Export downloads a JSON blob; import reads the file, confirms, calls `importData`, and refreshes. Storage errors render `ErrorFallback` instead of a blank screen.

- [ ] **Step 1: Replace `src/App.test.tsx` with the router smoke test**

```tsx
import { beforeEach, expect, test } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from './db/db'
import App from './App'

beforeEach(async () => { await db.delete(); await db.open() })

test('fresh install lands in SETUP with the picker', async () => {
  render(<App />)
  await waitFor(() =>
    expect(screen.getAllByRole('button', { name: 'use this shape today' }).length).toBeGreaterThan(0))
})

test('committing a shape moves to LIVE', async () => {
  render(<App />)
  await waitFor(() => screen.getAllByRole('button', { name: 'use this shape today' }))
  await userEvent.click(screen.getAllByRole('button', { name: 'use this shape today' })[0])
  await waitFor(() => expect(screen.getByText('Standard')).toBeInTheDocument())
  // LIVE shows blocks as buttons, no picker commit button remains
  expect(screen.queryByRole('button', { name: 'use this shape today' })).toBeNull()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- App`
Expected: FAIL — `App` still renders the placeholder `Shape`.

- [ ] **Step 3: Create `src/components/ErrorFallback.tsx`**

```tsx
export function ErrorFallback({ message }: { message: string }) {
  return (
    <main style={{ padding: '1.5rem' }}>
      <h1>Something went wrong</h1>
      <p>{message}</p>
      <p>Your day is safe — try reopening the app.</p>
    </main>
  )
}
```

- [ ] **Step 4: Rewrite `src/App.tsx`**

```tsx
import { useState } from 'react'
import { useAppData } from './hooks/useAppData'
import { SetupScreen } from './screens/SetupScreen'
import { LiveScreen } from './screens/LiveScreen'
import { ReportScreen } from './screens/ReportScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { ErrorFallback } from './components/ErrorFallback'
import { exportData, importData } from './db/transfer'

export default function App() {
  const data = useAppData()
  const [showSettings, setShowSettings] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (error) return <ErrorFallback message={error} />
  if (data.loading) return <main style={{ padding: '1.5rem' }}>…</main>

  const handleExport = async () => {
    const blob = new Blob([JSON.stringify(await exportData(), null, 2)],
      { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'shape-backup.json'; a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async (file: File) => {
    if (!confirm('Import replaces all data. Continue?')) return
    try {
      await importData(JSON.parse(await file.text()))
      await data.refresh()
      setShowSettings(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'import failed')
    }
  }

  if (showSettings) {
    return (
      <>
        <button onClick={() => setShowSettings(false)}>← back</button>
        <SettingsScreen
          appState={data.appState} onPatch={data.patchState}
          onExport={handleExport} onImport={handleImport}
        />
      </>
    )
  }

  const screen = data.dueReport ? (
    <ReportScreen report={data.dueReport} onContinue={data.dismissReport} />
  ) : data.dayState === 'LIVE' && data.todayLog ? (
    <LiveScreen log={data.todayLog} onLog={data.logBlock} />
  ) : (
    <SetupScreen
      templates={data.templates} onCommit={data.commit} onSaveTemplate={data.saveTemplate}
    />
  )

  return (
    <>
      {!data.dueReport && (
        <button style={{ position: 'fixed', top: 8, right: 8 }}
          aria-label="settings" onClick={() => setShowSettings(true)}>⚙</button>
      )}
      {screen}
    </>
  )
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- App`
Expected: PASS (2 tests).

- [ ] **Step 6: Full suite + typecheck + build**

Run: `npm test && npm run build`
Expected: all tests PASS; `tsc` clean; Vite build succeeds (service worker + manifest emitted).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: wire App router, settings, export/import, error fallback"
```

---

### Task 19: PWA icons + manual device smoke

**Files:**
- Create: `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`
- Modify: `index.html` (apple-touch-icon link)

**Interfaces:**
- Consumes: manifest from Task 1.
- Produces: installable app with icons; verified on a phone.

- [ ] **Step 1: Add monochrome PNG icons**

Generate three simple monochrome square PNGs (dark background `#111`, light glyph) at 192, 512, and 180 px. Any minimal mark is fine for v1.

- [ ] **Step 2: Add apple-touch-icon link to `index.html` head**

```html
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

- [ ] **Step 3: Build and preview**

Run: `npm run build && npm run preview`
Expected: served locally; no console errors; manifest + service worker load.

- [ ] **Step 4: Manual device check (verification skill)**

On the phone: open the preview URL over LAN, "Add to Home Screen", confirm it launches standalone, offline reload works, the SETUP picker swipes, a commit locks to LIVE, and export downloads a JSON file. Record results.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: add PWA icons and finalize installability"
```

---

## Self-Review

**Spec coverage:**
- Monochrome PWA, offline, installable → Tasks 1, 19. ✓
- Local + export/import → Tasks 6–9, 17, 18. ✓
- Ordered anchor blocks, no clock → types (Task 2), picker/editor (Tasks 12–13). ✓
- Named templates seeded + editable → Tasks 2, 6, 13, 16. ✓
- Chips + optional note, fixed vocabulary → Tasks 2, 11. ✓
- Two-state lifecycle, commit lock, no-scar → Tasks 4, 7, 10, 18. ✓
- Metric withholding structural rule → enforced by only ReportScreen aggregating (Task 14); other screens tested to show no counts. ✓
- First-light (3rd committed day) + weekly cadence, morning-gated → Tasks 5, 10, 18. ✓
- Snapshot integrity → Tasks 4, 7 (explicit test). ✓
- Push scoped to Phase 2; on-open picker is v1 initiation → App router (Task 18), notifications stub (Task 17). ✓
- Error handling (IndexedDB fallback, import validation+confirm, reseed) → Tasks 9, 18 (ErrorFallback + confirm); reseed via `ensureSeeded` (Task 6). ✓

**Placeholder scan:** No TBD/TODO; every code and test step contains real content. ✓

**Type consistency:** `Chip`, `Block`, `Template`, `LoggedBlock`, `DayLog`, `AppState` defined in Task 2 and used verbatim throughout. `buildCommit`/`deriveDayState` (Task 4) consumed by Task 7/10. `Report`/`isReportDue`/`reportWindow`/`computeReport` (Task 5) consumed by Task 10/14. `useAppData` surface (Task 10) consumed by Task 18. Names checked consistent across tasks. ✓

**Note on error handling depth:** the IndexedDB-in-memory fallback described in the spec (§9) is partially realized as an `ErrorFallback` screen rather than a full in-memory mirror. Full offline degradation is deferred; flagged here honestly rather than hidden.
