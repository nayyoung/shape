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

export async function closeDayLog(
  dayKey: string, entries: { blockId: string; chips: Chip[]; note?: string }[],
): Promise<void> {
  const log = await db.dayLogs.get(dayKey)
  if (!log || !log.committed) throw new Error('no committed day to close')
  const byId = new Map(entries.map((e) => [e.blockId, e]))
  log.blocks = log.blocks.map((b) => {
    const e = byId.get(b.blockId)
    return e ? { ...b, chips: e.chips, note: e.note ?? b.note } : b
  })
  log.closed = true
  await db.dayLogs.put(log)
}

export async function committedCount(): Promise<number> {
  return db.dayLogs.filter((l) => l.committed).count()
}

export async function allDayLogs(): Promise<DayLog[]> {
  return db.dayLogs.toArray()
}
