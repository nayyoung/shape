import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { getAppState, patchAppState, DEFAULT_APP_STATE } from './appState'

beforeEach(async () => { await db.delete(); await db.open() })

test('getAppState returns defaults on first run', async () => {
  expect(await getAppState()).toEqual(DEFAULT_APP_STATE)
})

test('patchAppState merges and persists', async () => {
  await patchAppState({ firstLightShown: true, lastReportDate: '2026-07-09' })
  const s = await getAppState()
  expect(s.firstLightShown).toBe(true)
  expect(s.lastReportDate).toBe('2026-07-09')
  expect(s.dayRolloverHour).toBe(4)
})
