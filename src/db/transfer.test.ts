import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { ensureSeeded } from './templates'
import { commitDay } from './dayLogs'
import { patchAppState } from './appState'
import { exportData, importData, isBackup } from './transfer'
import { SEED_TEMPLATES } from '../domain/seed'

beforeEach(async () => { await db.delete(); await db.open() })

test('export then import round-trips losslessly', async () => {
  await ensureSeeded()
  await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  await patchAppState({ firstLightShown: true })
  const backup = await exportData()

  await db.delete(); await db.open()
  await importData(backup)

  const restored = await exportData()
  expect(restored).toEqual(backup)
})

test('isBackup rejects malformed input', () => {
  expect(isBackup({ version: 1, templates: [], dayLogs: [], appState: {} })).toBe(false)
  expect(isBackup(null)).toBe(false)
  expect(isBackup('nope')).toBe(false)
})

test('importData throws on invalid backup', async () => {
  await expect(importData({ nope: true })).rejects.toThrow('invalid backup')
})
