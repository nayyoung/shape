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
