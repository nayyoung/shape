import type { AppState } from '../types'
import { db } from './db'

export const DEFAULT_APP_STATE: AppState = {
  id: 1, dayRolloverHour: 4, lastReportDate: null,
  firstLightShown: false, notificationsEnabled: false,
}

export async function getAppState(): Promise<AppState> {
  const existing = await db.appState.get(1)
  if (existing) return existing
  await db.appState.put(DEFAULT_APP_STATE)
  return DEFAULT_APP_STATE
}

export async function patchAppState(patch: Partial<AppState>): Promise<AppState> {
  const current = await getAppState()
  const next = { ...current, ...patch, id: 1 as const }
  await db.appState.put(next)
  return next
}
