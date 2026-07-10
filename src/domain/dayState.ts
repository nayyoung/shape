import type { DayLog, Template } from '../types'

export type DayState = 'SETUP' | 'LIVE'

export function deriveDayState(todayLog: DayLog | undefined): DayState {
  return todayLog?.committed ? 'LIVE' : 'SETUP'
}

export function buildCommit(dayKey: string, template: Template, now: number): DayLog {
  return {
    dayKey,
    templateName: template.name,
    committed: true,
    committedAt: now,
    blocks: template.blocks.map((b) => ({
      blockId: b.id, label: b.label, chips: [], subActions: b.subActions ?? [],
    })),
  }
}
