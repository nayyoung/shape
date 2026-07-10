export type Chip = 'flowed' | 'dragged' | 'swapped' | "didn't start" | 'interrupted'

export interface SubAction { id: string; label: string }

export interface Block { id: string; label: string; subActions: SubAction[] }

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
  // Reference material carried over from the template at commit time. Check
  // state for these is in-memory only (never persisted); they are ignored by
  // the report generator. See CR-01.
  subActions?: SubAction[]
}

export interface DayLog {
  dayKey: string          // 'YYYY-MM-DD', primary key
  templateName: string
  blocks: LoggedBlock[]
  committed: boolean
  committedAt: number
  closed?: boolean        // set by the wind-down close-the-day sheet (CR-04)
}

export interface AppState {
  id: 1                   // singleton row
  dayRolloverHour: number
  lastReportDate: string | null
  firstLightShown: boolean
  notificationsEnabled: boolean
  reminderTime: string | null   // 'HH:MM' for the morning prompt (CR-09)
}
