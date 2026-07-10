import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { commitDay, getDayLog, setBlockChips, closeDayLog, committedCount, allDayLogs } from './dayLogs'
import { SEED_TEMPLATES } from '../domain/seed'

beforeEach(async () => { await db.delete(); await db.open() })

test('commitDay stores a committed snapshot; re-commit is refused', async () => {
  await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  const log = await getDayLog('2026-07-09')
  expect(log?.committed).toBe(true)
  expect(log?.blocks.map((b) => b.label)).toEqual(['Morning wash', 'Deep Work', 'Reset', 'Admin'])
  await expect(commitDay('2026-07-09', SEED_TEMPLATES[1], 2)).rejects.toThrow('already committed')
})

test('setBlockChips updates only the targeted block', async () => {
  const committed = await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  const target = committed.blocks[1].blockId
  await setBlockChips('2026-07-09', target, ['dragged'], 'noisy room')
  const log = await getDayLog('2026-07-09')
  expect(log?.blocks[1].chips).toEqual(['dragged'])
  expect(log?.blocks[1].note).toBe('noisy room')
  expect(log?.blocks[0].chips).toEqual([])
})

test('editing a template later does NOT mutate a past committed day (snapshot)', async () => {
  // Commit today against the seeded Standard template, then persist a real
  // structural edit to that template through the store. The committed day
  // must retain its original block labels — proving the snapshot is a copy.
  const { saveTemplate } = await import('./templates')
  const edited = { ...SEED_TEMPLATES[0],
    blocks: SEED_TEMPLATES[0].blocks.map((b, i) =>
      i === 0 ? { ...b, label: 'CHANGED' } : b) }
  await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  await saveTemplate(edited)
  const log = await getDayLog('2026-07-09')
  expect(log?.blocks[0].label).toBe('Morning wash')
})

test('closeDayLog sets chips for all blocks and marks the day closed (CR-04)', async () => {
  const committed = await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  const [a, b] = committed.blocks
  await closeDayLog('2026-07-09', [
    { blockId: a.blockId, chips: ['flowed'] },
    { blockId: b.blockId, chips: [] },
  ])
  const log = await getDayLog('2026-07-09')
  expect(log?.closed).toBe(true)
  expect(log?.blocks[0].chips).toEqual(['flowed'])
  expect(log?.blocks[1].chips).toEqual([])
})

test('a day closed with zero chips is stored like any other (CR-04)', async () => {
  const committed = await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  await closeDayLog('2026-07-09', committed.blocks.map((b) => ({ blockId: b.blockId, chips: [] })))
  const log = await getDayLog('2026-07-09')
  expect(log?.closed).toBe(true)
  expect(log?.committed).toBe(true)
  expect(log?.blocks.every((b) => b.chips.length === 0)).toBe(true)
})

test('committedCount counts only committed days', async () => {
  await commitDay('2026-07-09', SEED_TEMPLATES[0], 1)
  await commitDay('2026-07-10', SEED_TEMPLATES[1], 1)
  expect(await committedCount()).toBe(2)
  expect((await allDayLogs()).length).toBe(2)
})
