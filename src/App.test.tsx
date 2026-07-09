import { beforeEach, expect, test, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from './db/db'
import * as templates from './db/templates'
import { commitDay } from './db/dayLogs'
import { dayKey } from './domain/dayKey'
import { SEED_TEMPLATES } from './domain/seed'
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
  // LIVE shows blocks as buttons, no picker commit button remains.
  // Wrapped in waitFor: 'Standard' also appears as a template title in the
  // SETUP picker, so the assertion above can resolve before the async
  // commit -> load round trip (IndexedDB writes/reads) has actually
  // finished. A bare assertion here raced and flaked under load — see
  // task-18-report.md for reproduction details.
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'use this shape today' })).toBeNull())
})

test('a storage failure at load shows the error fallback, not a blank screen', async () => {
  const spy = vi.spyOn(templates, 'ensureSeeded').mockRejectedValueOnce(new Error('storage boom'))
  render(<App />)
  await waitFor(() => expect(screen.getByText(/something went wrong/i)).toBeInTheDocument())
  spy.mockRestore()
})

test('first-light report surfaces once 3 prior days are committed, then clears on dismiss', async () => {
  // Seed 3 committed DayLogs for distinct PAST days (today itself is left
  // uncommitted) directly through the store, using the same dayKey() the
  // app's real clock will compute for "today" - this drives the real
  // isReportDue/reportWindow logic through <App/> + IndexedDB without
  // relying on wall-clock-dependent branching (only relative day offsets).
  const template = SEED_TEMPLATES[0]
  const now = new Date()
  for (let daysAgo = 1; daysAgo <= 3; daysAgo++) {
    const past = new Date(now.getTime() - daysAgo * 86_400_000)
    const key = dayKey(past, 4)
    await commitDay(key, template, past.getTime())
  }

  render(<App />)

  // (a) report surfaces on mount: 3 committed days exist, today is uncommitted.
  await waitFor(() => expect(screen.getByText('First light')).toBeInTheDocument())
  expect(screen.getByText(/3 days logged/)).toBeInTheDocument()

  // (b) dismissing clears the report and returns to the picker.
  await userEvent.click(screen.getByRole('button', { name: /start today/i }))
  await waitFor(() => expect(screen.queryByText('First light')).toBeNull())
  await waitFor(() =>
    expect(screen.getAllByRole('button', { name: 'use this shape today' }).length).toBeGreaterThan(0))
})
