# Shape

A monochrome, phone-first PWA for structuring your day. Shape asks **"what shape is today?"** — pick a template of named blocks in the morning, log lightweight outcome chips through the day, and review periodic reports without daily scores or streaks.

## Features

- Swipeable day templates (Standard, Wash, Low Energy Day, etc.), capped at 5 anchor blocks
- Two-phase day lifecycle: **Setup** (edit structure) → **Live** (log outcomes only)
- Fixed chip vocabulary (`flowed`, `dragged`, `swapped`, `didn't start`, `interrupted`)
- Per-block sub-actions: collapsible in-day reference steps, never tracked or reported
- One-pass **close-the-day** sheet so a day closes in seconds without registering a lapse
- Quiet descriptive presence line (`day 4 · Standard`) — presence, never a score
- Periodic reports with no denominators, streaks, or deficit framing
- Optional single morning prompt ("What shape is today?"), suppressed once the day is set
- Offline-first with IndexedDB (Dexie); manual JSON export/import plus automatic
  period-boundary backups (rotating snapshots, restorable from Settings)
- Installable PWA with service worker; monochrome surface with a single orange accent

## Development

```bash
npm install
npm run dev       # local dev server
npm test          # vitest
npm run build     # production build
```

## Stack

React · Vite · TypeScript · Dexie · Vitest · vite-plugin-pwa
