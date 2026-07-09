export type Chip = 'flowed' | 'dragged' | 'swapped' | "didn't start" | 'interrupted'

export interface Block { id: string; label: string }

export interface Template {
  id: string
  name: string
  blocks: Block[]
  archived: boolean
}

export interface LoggedBlock {
  blockId: string
  label: string
  chips: Chip[]
  note?: string
}

export interface DayLog {
  dayKey: string          // 'YYYY-MM-DD', primary key
  templateName: string
  blocks: LoggedBlock[]
  committed: boolean
  committedAt: number
}

export interface AppState {
  id: 1                   // singleton row
  dayRolloverHour: number
  lastReportDate: string | null
  firstLightShown: boolean
  notificationsEnabled: boolean
}
