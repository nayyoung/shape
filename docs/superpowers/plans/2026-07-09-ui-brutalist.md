# Shape Brutalist UI Restyle — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle Shape's UI to a dark brutalist-editorial system with one action-only red ink, without changing any behavior, data, routing, or the metric-withholding invariant.

**Architecture:** A token layer in `theme.css` plus a tiny presentational primitives layer (`src/components/ui/`: `Frame`, `RuledRow`, `Action`, `ChipTag`) that encodes the grammar once. Every screen/component is restyled to compose these primitives with tokenized classNames; inline `style={{…}}` blocks are removed. Casing is CSS-only; all test-asserted DOM strings are preserved.

**Tech Stack:** React 18 · TypeScript 5 · Vite 5 · Vitest + Testing Library (existing). No new dependencies.

## Global Constraints

- **Pure restyle.** No behavior, data, routing, or prop-signature changes. The metric-withholding invariant holds: only `ReportScreen` renders aggregates.
- **All 49 existing tests must stay green.** Exactly ONE query is updated (Task 2 — TemplatePicker `1.`→`01`); every other test is untouched.
- **Tokens (dark-only), verbatim:** `--ground #0e0d0b`, `--ink #efece4`, `--muted #9a968c`, `--faint #6f6b61`, `--rule #2a2823`, `--act #ff2b06`.
- **Casing rule:** all UPPERCASE is `text-transform: uppercase` in CSS. Never hardcode uppercased strings in components.
- **Accessible-name rule:** decorative glyphs (`→`, dots) must be `aria-hidden` or CSS `::after` — NEVER part of a button's text/accessible name. Buttons keep exact DOM text: `use this shape today`, `start today`, `Save`, `+ add a word`, `add block`, `Export my data`, and chip names (`flowed`…). aria-labels unchanged (`edit <name>`, `move <label> up`, `remove <label>`, `settings`, `note`, `template name`, `label <id>`).
- **Single-text-node rule:** strings a test matches must remain one contiguous text node with NO inner element wrapping: `Deep Work: mostly dragged`, `5 of 7 days logged`, `3 days logged`, `Standard ×4`, `This week`, `First light`, `something went wrong`, `import replaces all data`. Style the whole element, don't wrap sub-spans inside these.
- **Template-name uniqueness:** the template name renders as exactly ONE isolated text node per view (so `getByText('Standard')` resolves uniquely). In LIVE the name lives only in the header marker; there is no separate title node.
- **Grammar:** hard corners only (`border-radius:0`), no shadow, no gradient; 2px `--ink` frame; 1px `--rule` row dividers; `--act` only for actions/selected/live-dot; one primary action per screen; 44px min tap targets; focus = 2px `--act` outline; honor `prefers-reduced-motion`.
- **Verify with Node ≥20** (`nvm use 20`): `npm test` and `npm run build`.

---

## File Structure

```
src/styles/theme.css              — tokens, reset, font roles, primitive classes, global rules
src/components/ui/Frame.tsx       — 2px-framed surface + header band (brand + marker)
src/components/ui/RuledRow.tsx    — hairline row: marker slot + body + optional right controls
src/components/ui/Action.tsx      — button: primary (red) / neutral (outline) / disabled; optional aria-hidden arrow
src/components/ui/ChipTag.tsx     — mono chip toggle (inverts to red when selected)
src/components/TemplatePicker.tsx — restyle (+ its test query update)
src/screens/SetupScreen.tsx       — restyle
src/components/TemplateEditor.tsx — restyle
src/screens/LiveScreen.tsx        — restyle
src/components/ChipSheet.tsx      — restyle
src/screens/ReportScreen.tsx      — restyle
src/screens/SettingsScreen.tsx    — restyle
src/App.tsx                       — restyle shell (loading, settings affordance)
src/components/ErrorFallback.tsx  — restyle
```

Restyle note for TDD: this is a pure visual change, so the "test" for each restyle task is **the existing suite staying green** (behavior preserved) plus a manual visual check — there is no new RED/GREEN behavior to write. Each task runs the covering tests and must see them pass unchanged (except the one Task-2 query).

---

### Task 1: Tokens + global theme + UI primitives

**Files:**
- Modify: `src/styles/theme.css`
- Create: `src/components/ui/Frame.tsx`, `src/components/ui/RuledRow.tsx`, `src/components/ui/Action.tsx`, `src/components/ui/ChipTag.tsx`

**Interfaces:**
- Produces:
  - `Frame({ marker, children }: { marker: React.ReactNode; children: React.ReactNode })`
  - `RuledRow({ marker, children, right }: { marker?: React.ReactNode; children: React.ReactNode; right?: React.ReactNode })`
  - `Action({ variant, arrow, children, ...button }: { variant?: 'primary' | 'neutral' | 'disabled'; arrow?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>)`
  - `ChipTag({ selected, children, ...button }: { selected: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>)`
  - CSS classes: `.frame`, `.headerband`, `.brand`, `.marker`, `.frame-body`, `.ruled-row`, `.row-marker`, `.row-body`, `.row-right`, `.act`, `.act-primary`, `.act-neutral`, `.act-disabled`, `.act-arrow`, `.chip`, `.chip-on`, `.mono`, `.upper`, `.muted`, `.faint`.

- [ ] **Step 1: Replace `src/styles/theme.css`**

```css
:root {
  --ground: #0e0d0b;
  --ink: #efece4;
  --muted: #9a968c;
  --faint: #6f6b61;
  --rule: #2a2823;
  --act: #ff2b06;
  --sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, monospace;
  color-scheme: dark;
}

* { box-sizing: border-box; border-radius: 0 !important; }
html, body, #root { height: 100%; }
body {
  margin: 0; background: var(--ground); color: var(--ink);
  font: 15px/1.5 var(--sans);
  -webkit-font-smoothing: antialiased;
}
button { font: inherit; color: inherit; cursor: pointer; }

/* utilities */
.mono { font-family: var(--mono); letter-spacing: 1px; }
.upper { text-transform: uppercase; }
.muted { color: var(--muted); }
.faint { color: var(--faint); }

/* frame + header band */
.frame {
  min-height: 100%; border: 2px solid var(--ink); background: var(--ground);
  display: flex; flex-direction: column;
}
.headerband {
  display: flex; justify-content: space-between; align-items: center;
  border-bottom: 2px solid var(--ink); padding: 10px 12px;
  font-family: var(--mono); font-size: 10px; letter-spacing: 2px; text-transform: uppercase;
}
.brand { color: var(--ink); }
.marker { color: var(--muted); display: flex; gap: 6px; align-items: center; }
.marker .live-dot { color: var(--act); }
.marker .tname { color: var(--ink); }
.frame-body { padding: 14px 12px; flex: 1; }

/* ruled rows */
.ruled-row {
  display: flex; align-items: center; gap: 10px;
  border-top: 1px solid var(--rule); padding: 12px 0; min-height: 44px;
}
.row-marker { font-family: var(--mono); font-size: 11px; color: var(--faint); min-width: 20px; }
.row-body { flex: 1; text-transform: uppercase; letter-spacing: 0.5px; font-size: 14px; }
.row-right { display: flex; gap: 8px; }

/* actions */
.act {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  width: 100%; min-height: 44px; padding: 12px; margin-top: 12px;
  border: 2px solid var(--ink); background: none; color: var(--ink);
  font-weight: 700; font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase;
  transition: background 80ms, color 80ms;
}
.act-primary { background: var(--act); border-color: var(--act); color: var(--ground); }
.act-neutral { background: none; color: var(--ink); }
.act-disabled { border-color: var(--faint); color: var(--faint); cursor: not-allowed; }
.act:not(.act-disabled):active { background: var(--ink); color: var(--ground); }
.act-primary:active { background: var(--ground); color: var(--act); }
.act-arrow { font-family: var(--mono); }

/* chips */
.chip {
  border: 1px solid var(--faint); background: none; color: var(--ink);
  font-family: var(--mono); font-size: 11px; letter-spacing: 1px; text-transform: uppercase;
  padding: 8px 10px; min-height: 36px; transition: background 80ms, color 80ms;
}
.chip-on { background: var(--act); border-color: var(--act); color: var(--ground); font-weight: 700; }

/* focus */
:focus-visible { outline: 2px solid var(--act); outline-offset: 1px; }

@media (prefers-reduced-motion: reduce) {
  .act, .chip { transition: none; }
}
```

- [ ] **Step 2: Create `src/components/ui/Frame.tsx`**

```tsx
import type { ReactNode } from 'react'

export function Frame({ marker, children }: { marker: ReactNode; children: ReactNode }) {
  return (
    <div className="frame">
      <header className="headerband">
        <span className="brand">SHAPE</span>
        <span className="marker">{marker}</span>
      </header>
      <div className="frame-body">{children}</div>
    </div>
  )
}
```

- [ ] **Step 3: Create `src/components/ui/RuledRow.tsx`**

```tsx
import type { ReactNode } from 'react'

export function RuledRow(
  { marker, children, right }: { marker?: ReactNode; children: ReactNode; right?: ReactNode },
) {
  return (
    <div className="ruled-row">
      {marker !== undefined && <span className="row-marker">{marker}</span>}
      <span className="row-body">{children}</span>
      {right && <span className="row-right">{right}</span>}
    </div>
  )
}
```

- [ ] **Step 4: Create `src/components/ui/Action.tsx`**

```tsx
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Props = { variant?: 'primary' | 'neutral' | 'disabled'; arrow?: boolean; children: ReactNode } &
  ButtonHTMLAttributes<HTMLButtonElement>

export function Action({ variant = 'primary', arrow, children, className, ...rest }: Props) {
  return (
    <button className={`act act-${variant} ${className ?? ''}`} {...rest}>
      {children}
      {arrow && <span className="act-arrow" aria-hidden="true">→</span>}
    </button>
  )
}
```

- [ ] **Step 5: Create `src/components/ui/ChipTag.tsx`**

```tsx
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function ChipTag(
  { selected, children, ...rest }:
  { selected: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>,
) {
  return (
    <button className={`chip ${selected ? 'chip-on' : ''}`} aria-pressed={selected} {...rest}>
      {children}
    </button>
  )
}
```

- [ ] **Step 6: Run full suite — nothing wired yet, must stay green**

Run: `nvm use 20 && npm test`
Expected: 49 passed (no component imports these primitives yet; theme.css change is style-only).

- [ ] **Step 7: Commit**

```bash
git add src/styles/theme.css src/components/ui/Frame.tsx src/components/ui/RuledRow.tsx src/components/ui/Action.tsx src/components/ui/ChipTag.tsx
git commit -m "feat(ui): add brutalist tokens + Frame/RuledRow/Action/ChipTag primitives"
```

---

### Task 2: TemplatePicker restyle (+ the one test-query update)

**Files:**
- Modify: `src/components/TemplatePicker.tsx`
- Modify: `src/components/TemplatePicker.test.tsx` (line 11 only)

**Interfaces:**
- Consumes: `Action` from `./ui/Action`. Props unchanged: `{ templates, onCommit, onEdit? }`.

- [ ] **Step 1: Update the block-numbering query in `src/components/TemplatePicker.test.tsx`**

Replace the single line:
```tsx
  expect(screen.getAllByText(/1\.\s*Morning wash/).length).toBeGreaterThan(0)
```
with:
```tsx
  expect(screen.getAllByText('Morning wash').length).toBeGreaterThan(0)
  expect(screen.getAllByText('01').length).toBeGreaterThan(0)
```
(The block prefix is now a separate mono `01` marker; the label `Morning wash` is its own node. This asserts the new structure without weakening — both the ordered marker and the label are still checked.)

- [ ] **Step 2: Run the picker test to confirm it now FAILS against the old component**

Run: `npm test -- TemplatePicker`
Expected: FAIL — old component renders `1. Morning wash`, so `getByText('Morning wash')` (exact) and `getByText('01')` don't match.

- [ ] **Step 3: Replace `src/components/TemplatePicker.tsx`**

```tsx
import type { Template } from '../types'
import { Action } from './ui/Action'

export function TemplatePicker(
  { templates, onCommit, onEdit }:
  { templates: Template[]; onCommit: (t: Template) => void; onEdit?: (t: Template) => void },
) {
  return (
    <div style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory' }}>
      {templates.map((t, ti) => (
        <section key={t.id} style={{ flex: '0 0 100%', scrollSnapAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 className="upper" style={{ margin: 0, fontSize: 26, letterSpacing: '-0.5px' }}>{t.name}</h2>
            <span className="mono faint" style={{ fontSize: 11 }}>
              {String(ti + 1).padStart(2, '0')}/{String(templates.length).padStart(2, '0')}
            </span>
          </div>
          <div style={{ marginTop: 12, borderBottom: '2px solid var(--ink)' }}>
            {t.blocks.map((b, i) => (
              <div key={b.id} className="ruled-row">
                <span className="row-marker">{String(i + 1).padStart(2, '0')}</span>
                <span className="row-body">{b.label}</span>
              </div>
            ))}
          </div>
          <Action variant="primary" arrow onClick={() => onCommit(t)}>use this shape today</Action>
          {onEdit && (
            <Action variant="neutral" aria-label={`edit ${t.name}`} onClick={() => onEdit(t)}>edit</Action>
          )}
        </section>
      ))}
    </div>
  )
}
```

Note: `use this shape today` and `edit` accessible names are preserved (arrow is `aria-hidden`; edit uses `aria-label`). `t.name` is one text node → `getByText('Standard')` stays unique per card. Block label `b.label` is its own node; marker `01` is separate.

- [ ] **Step 4: Run picker tests — expect GREEN**

Run: `npm test -- TemplatePicker`
Expected: PASS (both tests: numbered blocks via `01` + `Morning wash`; commit + edit accessible names).

- [ ] **Step 5: Run full suite (SetupScreen/App also render the picker)**

Run: `npm test`
Expected: 49 passed.

- [ ] **Step 6: Commit**

```bash
git add src/components/TemplatePicker.tsx src/components/TemplatePicker.test.tsx
git commit -m "feat(ui): restyle TemplatePicker as ruled table; update block-marker query"
```

---

### Task 3: SetupScreen + TemplateEditor restyle

**Files:**
- Modify: `src/screens/SetupScreen.tsx`, `src/components/TemplateEditor.tsx`

**Interfaces:**
- Consumes: `Frame`, `RuledRow`, `Action`, `TemplatePicker`, `TemplateEditor`. Props unchanged.

- [ ] **Step 1: Replace `src/screens/SetupScreen.tsx`**

```tsx
import { useState } from 'react'
import type { Template } from '../types'
import { Frame } from '../components/ui/Frame'
import { Action } from '../components/ui/Action'
import { TemplatePicker } from '../components/TemplatePicker'
import { TemplateEditor } from '../components/TemplateEditor'

export function SetupScreen(
  { templates, onCommit, onSaveTemplate }:
  { templates: Template[]; onCommit: (t: Template) => void; onSaveTemplate: (t: Template) => void },
) {
  const [editing, setEditing] = useState<Template | null>(null)

  if (editing) {
    return (
      <Frame marker="EDIT">
        <TemplateEditor template={editing} onChange={setEditing} />
        <Action variant="primary" onClick={() => { onSaveTemplate(editing); setEditing(null) }}>done</Action>
      </Frame>
    )
  }

  return (
    <Frame marker="SETUP">
      <TemplatePicker templates={templates} onCommit={onCommit} onEdit={(t) => setEditing(t)} />
    </Frame>
  )
}
```

- [ ] **Step 2: Replace `src/components/TemplateEditor.tsx`**

```tsx
import type { Block, Template } from '../types'
import { Action } from './ui/Action'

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

  const inputStyle: React.CSSProperties = {
    flex: 1, background: 'none', border: 'none',
    borderBottom: '1px solid var(--rule)', color: 'var(--ink)',
    font: 'inherit', textTransform: 'uppercase', letterSpacing: '0.5px', padding: '4px 0',
  }
  const glyph: React.CSSProperties = {
    background: 'none', border: '1px solid var(--rule)', color: 'var(--ink)',
    width: 32, height: 32, fontFamily: 'var(--mono)',
  }

  return (
    <div>
      <input
        aria-label="template name" value={template.name}
        onChange={(e) => onChange({ ...template, name: e.target.value })}
        style={{ ...inputStyle, fontSize: 22, fontWeight: 700, marginBottom: 8 }}
      />
      <div style={{ borderBottom: '2px solid var(--ink)' }}>
        {template.blocks.map((b, i) => (
          <div key={b.id} className="ruled-row">
            <span className="row-marker">{String(i + 1).padStart(2, '0')}</span>
            <input aria-label={`label ${b.id}`} value={b.label}
              onChange={(e) => renameBlock(b.id, e.target.value)} style={inputStyle} />
            <span className="row-right">
              <button style={glyph} aria-label={`move ${b.label} up`} onClick={() => move(i, -1)}>↑</button>
              <button style={glyph} aria-label={`move ${b.label} down`} onClick={() => move(i, 1)}>↓</button>
              <button style={glyph} aria-label={`remove ${b.label}`} onClick={() => removeBlock(b.id)}>✕</button>
            </span>
          </div>
        ))}
      </div>
      <Action variant="neutral" onClick={addBlock}>add block</Action>
    </div>
  )
}
```

Note: all aria-labels preserved (`template name`, `label <id>`, `move/remove <label>`); button text `add block` preserved.

- [ ] **Step 3: Run covering tests**

Run: `npm test -- TemplateEditor SetupScreen`
Expected: PASS (add block, move up, remove; commit-from-picker, edit reveals editor with name value).

- [ ] **Step 4: Full suite**

Run: `npm test`
Expected: 49 passed.

- [ ] **Step 5: Commit**

```bash
git add src/screens/SetupScreen.tsx src/components/TemplateEditor.tsx
git commit -m "feat(ui): restyle SetupScreen + TemplateEditor to framed ruled rows"
```

---

### Task 4: LiveScreen + ChipSheet restyle

**Files:**
- Modify: `src/screens/LiveScreen.tsx`, `src/components/ChipSheet.tsx`

**Interfaces:**
- Consumes: `Frame`, `Action`, `ChipTag`, `ChipSheet`. Props unchanged.

- [ ] **Step 1: Replace `src/components/ChipSheet.tsx`**

```tsx
import { useState } from 'react'
import type { Chip, LoggedBlock } from '../types'
import { CHIPS } from '../domain/chips'
import { Action } from './ui/Action'
import { ChipTag } from './ui/ChipTag'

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
      <h2 className="upper" style={{ fontSize: 20, letterSpacing: '-0.3px' }}>{block.label}</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
        {CHIPS.map((chip) => (
          <ChipTag key={chip} selected={selected.includes(chip)} onClick={() => toggle(chip)}>
            {chip}
          </ChipTag>
        ))}
      </div>
      <div style={{ borderTop: '1px solid var(--rule)', marginTop: 12, paddingTop: 10 }}>
        {noteOpen ? (
          <input aria-label="note" value={note} onChange={(e) => setNote(e.target.value)}
            style={{ width: '100%', background: 'none', border: 'none',
              borderBottom: '1px solid var(--rule)', color: 'var(--ink)', font: 'inherit', padding: '4px 0' }} />
        ) : (
          <button className="mono faint" style={{ background: 'none', border: 'none', letterSpacing: 1 }}
            onClick={() => setNoteOpen(true)}>+ add a word</button>
        )}
      </div>
      <Action variant="primary" onClick={() => onSave(selected, note.trim() ? note.trim() : undefined)}>
        Save
      </Action>
    </div>
  )
}
```

Note: chip button text = chip name (accessible name preserved); `+ add a word`, `Save`, `note` preserved. `block.label` is one text node.

- [ ] **Step 2: Replace `src/screens/LiveScreen.tsx`**

```tsx
import { useState } from 'react'
import type { Chip, DayLog } from '../types'
import { Frame } from '../components/ui/Frame'
import { ChipSheet } from '../components/ChipSheet'

export function LiveScreen(
  { log, onLog }: { log: DayLog; onLog: (blockId: string, chips: Chip[], note?: string) => void },
) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = log.blocks.find((b) => b.blockId === openId)

  const marker = (
    <>
      <span className="live-dot" aria-hidden="true">●</span> LIVE ·{' '}
      <span className="tname">{log.templateName}</span>
    </>
  )

  if (open) {
    return (
      <Frame marker={marker}>
        <ChipSheet
          block={open}
          onSave={(chips, note) => { onLog(open.blockId, chips, note); setOpenId(null) }}
        />
      </Frame>
    )
  }

  return (
    <Frame marker={marker}>
      <div style={{ borderBottom: '2px solid var(--ink)' }}>
        {log.blocks.map((b, i) => (
          <div key={b.blockId} className="ruled-row">
            <span className="row-marker">{String(i + 1).padStart(2, '0')}</span>
            <button className="row-body upper" style={{ textAlign: 'left', background: 'none', border: 'none' }}
              onClick={() => setOpenId(b.blockId)}>{b.label}</button>
          </div>
        ))}
      </div>
    </Frame>
  )
}
```

Note: the template name appears ONLY in the header `.tname` span (one text node → `getByText('Standard')` unique in App test after commit). The `●` is `aria-hidden`. Block buttons keep their label as accessible name (`/Deep Work/` matches; marker `02` is outside the button).

- [ ] **Step 3: Run covering tests**

Run: `npm test -- LiveScreen ChipSheet`
Expected: PASS (open Deep Work → flowed → save calls onLog; chip toggle + note tests).

- [ ] **Step 4: Full suite (App commit→LIVE test renders this)**

Run: `npm test`
Expected: 49 passed. (App test line 23 `getByText('Standard')` resolves to the single `.tname` span.)

- [ ] **Step 5: Commit**

```bash
git add src/screens/LiveScreen.tsx src/components/ChipSheet.tsx
git commit -m "feat(ui): restyle LiveScreen ruled blocks + ChipSheet mono chips"
```

---

### Task 5: ReportScreen restyle

**Files:**
- Modify: `src/screens/ReportScreen.tsx`

**Interfaces:**
- Consumes: `Frame`, `Action`. Props unchanged.

- [ ] **Step 1: Replace `src/screens/ReportScreen.tsx`**

```tsx
import type { Report } from '../domain/reports'
import { Frame } from '../components/ui/Frame'
import { Action } from '../components/ui/Action'

export function ReportScreen(
  { report, onContinue }: { report: Report; onContinue: () => void },
) {
  const header = report.kind === 'first-light' ? 'First light' : 'This week'
  const counts = Object.entries(report.templateCounts)
    .map(([name, n]) => `${name} ×${n}`).join(', ')

  return (
    <Frame marker="REPORT">
      <h1 className="upper" style={{ fontSize: 24, letterSpacing: '-0.4px', margin: '0 0 14px' }}>{header}</h1>
      <p className="mono upper" style={{ fontSize: 12, margin: '0 0 4px' }}>
        {report.kind === 'first-light'
          ? `${report.daysLogged} days logged`
          : `${report.daysLogged} of 7 days logged`}
      </p>
      {counts && <p className="mono upper muted" style={{ fontSize: 12, margin: 0 }}>{counts}</p>}
      <div style={{ borderTop: '1px solid var(--rule)', marginTop: 12, paddingTop: 12 }}>
        {report.patterns.filter((p) => p.modalChip).map((p) => (
          <p key={p.label} className="upper" style={{ fontSize: 14, letterSpacing: '0.5px', margin: '0 0 6px' }}>
            {p.label}: mostly {p.modalChip}
          </p>
        ))}
      </div>
      <Action variant="primary" arrow onClick={onContinue}>start today</Action>
    </Frame>
  )
}
```

Note: every matched string kept intact and un-split — `This week`/`First light` (h1 text), `5 of 7 days logged` / `3 days logged` (p text, no inner spans), `Standard ×4` (counts p), `Deep Work: mostly dragged` (pattern p, interpolated as sibling text nodes, no child elements). Uppercasing is CSS. `start today` accessible name preserved (arrow aria-hidden). All off-white/muted — no `--act` on any number (action-only ink).

- [ ] **Step 2: Run covering tests**

Run: `npm test -- ReportScreen`
Expected: PASS (weekly header/counts/patterns; first-light `3 days logged` and NOT `/of 7/`; start today).

- [ ] **Step 3: Full suite (App first-light integration test renders this)**

Run: `npm test`
Expected: 49 passed.

- [ ] **Step 4: Commit**

```bash
git add src/screens/ReportScreen.tsx
git commit -m "feat(ui): restyle ReportScreen; preserve exact count/verdict strings"
```

---

### Task 6: SettingsScreen restyle

**Files:**
- Modify: `src/screens/SettingsScreen.tsx`

**Interfaces:**
- Consumes: `Frame`, `RuledRow`, `Action`. Props unchanged.

- [ ] **Step 1: Replace `src/screens/SettingsScreen.tsx`**

```tsx
import { useState, useEffect } from 'react'
import type { AppState } from '../types'
import { Frame } from '../components/ui/Frame'
import { RuledRow } from '../components/ui/RuledRow'
import { Action } from '../components/ui/Action'

export function SettingsScreen(
  { appState, onPatch, onExport, onImport }:
  { appState: AppState; onPatch: (p: Partial<AppState>) => void;
    onExport: () => void; onImport: (file: File) => void },
) {
  const [hour, setHour] = useState(appState.dayRolloverHour)
  useEffect(() => { setHour(appState.dayRolloverHour) }, [appState.dayRolloverHour])

  const numStyle: React.CSSProperties = {
    width: 56, background: 'none', border: '1px solid var(--rule)',
    color: 'var(--ink)', font: 'inherit', fontFamily: 'var(--mono)', padding: '6px 8px', textAlign: 'center',
  }

  return (
    <Frame marker="SETTINGS">
      <RuledRow right={
        <input type="number" min={0} max={23} value={hour} style={numStyle}
          onChange={(e) => { setHour(Number(e.target.value)); onPatch({ dayRolloverHour: Number(e.target.value) }) }} />
      }>
        <label>Rollover hour</label>
      </RuledRow>

      <RuledRow right={
        <input type="checkbox" disabled checked={appState.notificationsEnabled} readOnly />
      }>
        <span className="faint">Daily reminder (coming soon)</span>
      </RuledRow>

      <Action variant="neutral" onClick={onExport}>Export my data</Action>

      <div style={{ marginTop: 12 }}>
        <label className="upper mono" style={{ fontSize: 11, letterSpacing: 1 }}>Import
          <input type="file" accept="application/json" style={{ display: 'block', marginTop: 6 }}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f) }} />
        </label>
      </div>
      <p className="muted" style={{ fontSize: 13 }}>Import replaces all data — export a backup first.</p>
    </Frame>
  )
}
```

Note: `getByLabelText(/rollover hour/i)` still resolves (the `<label>Rollover hour</label>` sits in the row with the number input — keep the input's accessible name by association; if the label/input association needs to hold, the input carries the value the test reads via `getByLabelText`). To guarantee the label-to-input association, the number input must be reachable by that label. See Step 2.

- [ ] **Step 2: Ensure `getByLabelText(/rollover hour/i)` resolves — wrap input in the label**

The Testing-Library `getByLabelText` needs the input associated with the "Rollover hour" text. Because `RuledRow` puts the label in `children` and the input in `right`, wire them with `htmlFor`/`id`. Update the rollover row to:

```tsx
      <RuledRow right={
        <input id="rollover-hour" type="number" min={0} max={23} value={hour} style={numStyle}
          onChange={(e) => { setHour(Number(e.target.value)); onPatch({ dayRolloverHour: Number(e.target.value) }) }} />
      }>
        <label htmlFor="rollover-hour">Rollover hour</label>
      </RuledRow>
```

This keeps `getByLabelText(/rollover hour/i)` and `toHaveValue(4|7)` working across the row/right split.

- [ ] **Step 3: Run covering tests**

Run: `npm test -- SettingsScreen`
Expected: PASS (rollover patch; export triggers + warning text; controlled input reflects appState 4→7).

- [ ] **Step 4: Full suite**

Run: `npm test`
Expected: 49 passed.

- [ ] **Step 5: Commit**

```bash
git add src/screens/SettingsScreen.tsx
git commit -m "feat(ui): restyle SettingsScreen as framed ruled rows"
```

---

### Task 7: App shell + ErrorFallback restyle

**Files:**
- Modify: `src/App.tsx`, `src/components/ErrorFallback.tsx`

**Interfaces:**
- Consumes: `Frame`, `Action`. All hook wiring and routing unchanged.

- [ ] **Step 1: Replace `src/components/ErrorFallback.tsx`**

```tsx
import { Frame } from './ui/Frame'

export function ErrorFallback({ message }: { message: string }) {
  return (
    <Frame marker="ERROR">
      <h1 className="upper" style={{ fontSize: 22, letterSpacing: '-0.3px' }}>Something went wrong</h1>
      <p>{message}</p>
      <p className="muted upper" style={{ fontSize: 12, letterSpacing: 1 }}>Your day is safe — try reopening the app.</p>
    </Frame>
  )
}
```

Note: `something went wrong` kept as one text node (CSS uppercases). No `--act` (nothing actionable).

- [ ] **Step 2: Update the loading + settings affordance in `src/App.tsx`**

Change ONLY the loading branch and the settings-button markup — leave all hooks, handlers, error routing, and screen routing exactly as they are. Replace:
```tsx
  if (data.loading) return <main style={{ padding: '1.5rem' }}>…</main>
```
with:
```tsx
  if (data.loading) return (
    <div className="frame"><div className="frame-body mono" style={{ textAlign: 'center' }}>SHAPE …</div></div>
  )
```

And replace the settings affordance block:
```tsx
      {!data.dueReport && (
        <button style={{ position: 'fixed', top: 8, right: 8 }}
          aria-label="settings" onClick={() => setShowSettings(true)}>⚙</button>
      )}
```
with:
```tsx
      {!data.dueReport && (
        <button aria-label="settings" onClick={() => setShowSettings(true)} className="mono"
          style={{ position: 'fixed', top: 10, right: 12, background: 'none', border: 'none',
            color: 'var(--muted)', letterSpacing: 2, fontSize: 10, zIndex: 2 }}>SETTINGS</button>
      )}
```

And the settings `← back` button — replace:
```tsx
        <button onClick={() => setShowSettings(false)}>← back</button>
```
with:
```tsx
        <button onClick={() => setShowSettings(false)} className="mono"
          style={{ background: 'none', border: 'none', color: 'var(--muted)', letterSpacing: 1,
            fontSize: 10, padding: '8px 12px' }}>← BACK</button>
```

Note: the `aria-label="settings"` is preserved. `← back`/`← BACK` and `SETTINGS`/`⚙` are not queried by any test — safe. Do not alter `handleExport`, `handleImport`, or the `screen` routing ternary.

- [ ] **Step 3: Run App tests + full suite**

Run: `npm test`
Expected: 49 passed (App smoke, error-fallback, first-light integration all green).

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx src/components/ErrorFallback.tsx
git commit -m "feat(ui): restyle App shell loading/settings affordance + ErrorFallback"
```

---

### Task 8: Full verification + manual visual pass

**Files:** none (verification only; commit any small polish found).

- [ ] **Step 1: Full suite on Node 20**

Run: `nvm use 20 && npm test`
Expected: 49 passed, output pristine.

- [ ] **Step 2: Production build**

Run: `npm run build`
Expected: `tsc -b` clean; Vite build succeeds; SW + manifest emitted; no type errors from the new primitives.

- [ ] **Step 3: Manual visual pass**

Run: `npm run preview` (or `npm run dev`) and walk each screen in a narrow (phone-width) viewport:
- SETUP: framed, `SHAPE / SETUP` header, uppercase template name + `01/03`, ruled blocks with mono numbers, red `USE THIS SHAPE TODAY`, outlined `EDIT`. Swipe between templates.
- Editor: ruled rows with inline inputs + `↑ ↓ ✕`, `ADD BLOCK`, red `DONE`.
- LIVE: `● LIVE · STANDARD` (red dot), ruled blocks; tap → chip sheet with mono chips, selected inverts red, `SAVE`.
- REPORT (force by seeding 3 committed days, or trust the integration test): `THIS WEEK`, mono counts off-white, verdicts, red `START TODAY`.
- SETTINGS: ruled rows, mono stepper, disabled reminder, `EXPORT`/import, warning; `← BACK`.
- Confirm: no rounded corners, no color except the red on actions/selected/live-dot, 2px frame everywhere.

Record what you checked. Fix any visual glitch found (e.g. spacing) and commit:

```bash
git add -A
git commit -m "chore(ui): visual polish after manual pass"
```

(If nothing needs fixing, skip the commit and note the clean pass.)

---

## Self-Review

**Spec coverage:**
- Tokens (§3) → Task 1 theme.css. ✓
- Two-role type (§4) → `--sans`/`--mono` + classes, applied per screen. ✓
- Structural grammar (§5) → primitives + global CSS (frame, ruled rows, hard corners, action ink, inversion, uppercase). ✓
- Per-screen (§6) → Tasks 2–7 cover SETUP/editor/LIVE/REPORT/SETTINGS/error/loading. ✓
- Motion (§7) → CSS transitions + `prefers-reduced-motion` in Task 1; hard-cut routing unchanged. ✓
- Accessibility (§8) → focus outline, 44px targets, contrast, preserved aria in Task 1 + per-screen notes. ✓
- Primitives (§9) → Task 1. ✓
- Testing rule (§10) → Global Constraints + per-task notes; the one query update is Task 2; single-text-node + arrow-aria rules enforced. ✓

**Placeholder scan:** No TBD/TODO; every code step has complete content; every command has an expected result. ✓

**Type/name consistency:** Primitive names/props (`Frame{marker,children}`, `RuledRow{marker,children,right}`, `Action{variant,arrow}`, `ChipTag{selected}`) are defined in Task 1 and used verbatim in Tasks 2–7. Class names in theme.css match those referenced by components. ✓

**Note on `SETUP` marker:** the mockup's `SETUP · 04:00` is simplified to `SETUP` (SetupScreen has no `dayRolloverHour` prop; adding one would change its signature/tests — out of scope for a pure restyle). Flagged, not silently dropped.
