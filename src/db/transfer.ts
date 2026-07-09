import type { AppState, DayLog, Template } from '../types'
import { db } from './db'
import { DEFAULT_APP_STATE } from './appState'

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
    appState: (await db.appState.get(1)) ?? DEFAULT_APP_STATE,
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
