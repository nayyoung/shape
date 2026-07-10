import type { AppState, Chip, DayLog } from '../types'

export interface BlockPattern { label: string; modalChip: Chip | null }
export interface Report {
  kind: 'first-light' | 'weekly'
  daysLogged: number
  templateCounts: Record<string, number>
  patterns: BlockPattern[]
}

/**
 * Ordinal of the current day within the active report period (CR-06): the count
 * of committed days since the last report. Descriptive presence only — it
 * answers "am I still doing this?", never "am I doing it well?".
 */
export function periodDayOrdinal(logs: DayLog[], lastReportDate: string | null): number {
  return logs.filter(
    (l) => l.committed && (lastReportDate === null || l.dayKey > lastReportDate),
  ).length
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
