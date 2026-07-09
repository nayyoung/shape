# Shape

A monochrome, phone-first PWA for structuring your day. Shape asks **"what shape is today?"** — pick a template of named blocks in the morning, log lightweight outcome chips through the day, and review periodic reports without daily scores or streaks.

## Features

- Swipeable day templates (Standard, Wash, Low Energy Day, etc.)
- Two-phase day lifecycle: **Setup** (edit structure) → **Live** (log outcomes only)
- Fixed chip vocabulary (`flowed`, `dragged`, `swapped`, `didn't start`, `interrupted`)
- Offline-first with IndexedDB (Dexie); manual JSON export/import
- Installable PWA with service worker

## Development

```bash
npm install
npm run dev       # local dev server
npm test          # vitest
npm run build     # production build
```

## Stack

React · Vite · TypeScript · Dexie · Vitest · vite-plugin-pwa

## Design

See [docs/superpowers/specs/2026-07-09-daystructure-design.md](docs/superpowers/specs/2026-07-09-daystructure-design.md) for the full design spec.
