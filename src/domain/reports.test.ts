import { isReportDue, computeReport, reportWindow, daysBetween, periodDayOrdinal } from './reports'
import type { AppState, DayLog } from '../types'

const base: AppState = { id: 1, dayRolloverHour: 4, lastReportDate: null,
  firstLightShown: false, notificationsEnabled: false, reminderTime: null }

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

test('periodDayOrdinal counts committed days since the last report (CR-06)', () => {
  const logs = [
    log('2026-07-09', 'Standard', []),
    log('2026-07-11', 'Wash', []),
    log('2026-07-12', 'Standard', []),
  ]
  // No prior report: every committed day counts.
  expect(periodDayOrdinal(logs, null)).toBe(3)
  // Since the 9th: only the 11th and 12th are in the current period.
  expect(periodDayOrdinal(logs, '2026-07-09')).toBe(2)
})

test('report output contains no reference to sub-actions (CR-01)', () => {
  const logs: DayLog[] = [{
    dayKey: '2026-07-10', templateName: 'Standard', committed: true, committedAt: 0,
    blocks: [{
      blockId: 'a', label: 'Morning wash', chips: ['flowed'],
      subActions: [{ id: 's1', label: 'detangle' }],
    }],
  }]
  const r = computeReport('weekly', logs)
  expect(JSON.stringify(r)).not.toContain('subAction')
  expect(JSON.stringify(r)).not.toContain('detangle')
})
