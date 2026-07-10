import { useCallback, useEffect, useState } from 'react'
import type { AppState, Chip, DayLog, Template } from '../types'
import { dayKey } from '../domain/dayKey'
import { deriveDayState, type DayState } from '../domain/dayState'
import {
  computeReport, isReportDue, periodDayOrdinal, reportWindow, type Report,
} from '../domain/reports'
import { ensureSeeded, listTemplates, saveTemplate as saveT, deleteTemplate } from '../db/templates'
import { getDayLog, commitDay, setBlockChips, closeDayLog, allDayLogs } from '../db/dayLogs'
import { getAppState, patchAppState, DEFAULT_APP_STATE } from '../db/appState'
import { writeAutoBackup } from '../db/backup'

const defaultNow = () => new Date()

export function useAppData(now: () => Date = defaultNow) {
  const [loading, setLoading] = useState(true)
  const [templates, setTemplates] = useState<Template[]>([])
  const [todayLog, setTodayLog] = useState<DayLog | undefined>(undefined)
  const [appState, setAppState] = useState<AppState | null>(null)
  const [dueReport, setDueReport] = useState<Report | null>(null)
  const [dayOrdinal, setDayOrdinal] = useState(0)
  const [error, setError] = useState<Error | null>(null)

  const guard = useCallback(async (fn: () => Promise<void>) => {
    try {
      await fn()
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)))
    }
  }, [])

  const load = useCallback(async () => {
    try {
      await ensureSeeded()
      const state = await getAppState()
      const key = dayKey(now(), state.dayRolloverHour)
      const log = await getDayLog(key)
      const logs = await allDayLogs()
      const count = logs.filter((l) => l.committed).length
      const due = isReportDue(state, count, key)
      if (due && !log?.committed) {
        // Snapshot before surfacing the report — a period boundary is exactly
        // where a bounded-loss guarantee matters (CR-07).
        await writeAutoBackup(key, now().getTime())
        setDueReport(computeReport(due, reportWindow(state, logs)))
      } else {
        setDueReport(null)
      }
      setDayOrdinal(periodDayOrdinal(logs, state.lastReportDate))
      setTemplates(await listTemplates())
      setTodayLog(log)
      setAppState(state)
      setLoading(false)
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)))
      setLoading(false)
    }
  }, [now])

  useEffect(() => { void load() }, [load])

  const commit = useCallback(async (template: Template) => {
    await guard(async () => {
      const state = await getAppState()
      const key = dayKey(now(), state.dayRolloverHour)
      await commitDay(key, template, now().getTime())
      await load()
    })
  }, [load, now, guard])

  const logBlock = useCallback(async (blockId: string, chips: Chip[], note?: string) => {
    await guard(async () => {
      const state = await getAppState()
      const key = dayKey(now(), state.dayRolloverHour)
      await setBlockChips(key, blockId, chips, note)
      setTodayLog(await getDayLog(key))
    })
  }, [now, guard])

  const closeDay = useCallback(
    async (entries: { blockId: string; chips: Chip[]; note?: string }[]) => {
      await guard(async () => {
        const state = await getAppState()
        const key = dayKey(now(), state.dayRolloverHour)
        await closeDayLog(key, entries)
        setTodayLog(await getDayLog(key))
      })
    }, [now, guard])

  const dismissReport = useCallback(async () => {
    await guard(async () => {
      if (!dueReport || !appState) return
      const key = dayKey(now(), appState.dayRolloverHour)
      await patchAppState({ firstLightShown: true, lastReportDate: key })
      setDueReport(null)
      await load()
    })
  }, [dueReport, appState, now, load, guard])

  const saveTemplate = useCallback(async (t: Template) => {
    await guard(async () => { await saveT(t); await load() })
  }, [load, guard])
  const removeTemplate = useCallback(async (id: string) => {
    await guard(async () => { await deleteTemplate(id); await load() })
  }, [load, guard])
  const patchState = useCallback(async (p: Partial<AppState>) => {
    await guard(async () => { await patchAppState(p); await load() })
  }, [load, guard])

  const dayState: DayState = deriveDayState(todayLog)

  return {
    loading, dayState, templates, todayLog, dueReport, dayOrdinal, error,
    appState: appState ?? DEFAULT_APP_STATE,
    commit, logBlock, closeDay, saveTemplate, removeTemplate, dismissReport,
    patchState, refresh: load,
  }
}
