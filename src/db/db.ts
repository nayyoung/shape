import Dexie, { type Table } from 'dexie'
import type { AppState, DayLog, Template } from '../types'

export interface BackupRow {
  id?: number
  createdAt: number
  dayKey: string
  data: unknown          // a Backup snapshot (see db/transfer.ts)
}

export class ShapeDB extends Dexie {
  templates!: Table<Template, string>
  dayLogs!: Table<DayLog, string>
  appState!: Table<AppState, number>
  backups!: Table<BackupRow, number>

  constructor() {
    super('shape')
    this.version(1).stores({
      templates: 'id, name, archived',
      dayLogs: 'dayKey, committed',
      appState: 'id',
    })
    // v2 (CR-07): rotating automatic backups. Lands before the migration-
    // bearing schema change below so a snapshot always predates it.
    this.version(2).stores({
      backups: '++id, createdAt',
    })
    // v3 (CR-01): per-block sub-actions. Default existing blocks to [] so the
    // template editor and live view never meet an undefined list.
    this.version(3).stores({}).upgrade(async (tx) => {
      await tx.table('templates').toCollection().modify((t: Template) => {
        for (const b of t.blocks) {
          if (!Array.isArray((b as { subActions?: unknown }).subActions)) {
            b.subActions = []
          }
        }
      })
    })
  }
}

export const db = new ShapeDB()
