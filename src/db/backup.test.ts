import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { ensureSeeded } from './templates'
import { commitDay, getDayLog } from './dayLogs'
import { patchAppState } from './appState'
import { writeAutoBackup, listAutoBackups, restoreAutoBackup } from './backup'
import { SEED_TEMPLATES } from '../domain/seed'

beforeEach(async () => { await db.delete(); await db.open() })

test('an automatic backup round-trips through importData (CR-07)', async () => {
  await ensureSeeded()
  await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  await patchAppState({ firstLightShown: true })

  await writeAutoBackup('2026-07-09', 100)
  const [row] = await listAutoBackups()
  expect(row.dayKey).toBe('2026-07-09')

  await db.templates.clear(); await db.dayLogs.clear(); await db.appState.clear()
  await restoreAutoBackup(row.id!)

  expect(await db.templates.count()).toBe(3)
  expect((await getDayLog('2026-07-09'))?.committed).toBe(true)
})

test('keeps only the three most recent snapshots (CR-07)', async () => {
  await ensureSeeded()
  for (const [i, key] of ['2026-07-08', '2026-07-09', '2026-07-10', '2026-07-11'].entries()) {
    await writeAutoBackup(key, 100 + i)
  }
  const rows = await listAutoBackups()
  expect(rows.map((r) => r.dayKey)).toEqual(['2026-07-11', '2026-07-10', '2026-07-09'])
})

test('a second backup for the same day is deduped (CR-07)', async () => {
  await ensureSeeded()
  await writeAutoBackup('2026-07-09', 100)
  await writeAutoBackup('2026-07-09', 200)
  expect((await listAutoBackups()).length).toBe(1)
})
