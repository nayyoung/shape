import { deriveDayState, buildCommit } from './dayState'
import { SEED_TEMPLATES } from './seed'

test('no log for today → SETUP', () => {
  expect(deriveDayState(undefined)).toBe('SETUP')
})

test('uncommitted log for today → still SETUP (no scar)', () => {
  const log = { dayKey: '2026-07-09', templateName: 'Standard', blocks: [],
    committed: false, committedAt: 0 }
  expect(deriveDayState(log)).toBe('SETUP')
})

test('committed log for today → LIVE', () => {
  const log = buildCommit('2026-07-09', SEED_TEMPLATES[0], 123)
  expect(deriveDayState(log)).toBe('LIVE')
})

test('buildCommit snapshots block labels with empty chips', () => {
  const log = buildCommit('2026-07-09', SEED_TEMPLATES[0], 123)
  expect(log.committed).toBe(true)
  expect(log.committedAt).toBe(123)
  expect(log.templateName).toBe('Standard')
  expect(log.blocks.map((b) => b.label)).toEqual(['Morning wash', 'Deep Work', 'Reset', 'Admin'])
  expect(log.blocks.every((b) => b.chips.length === 0)).toBe(true)
  expect(log.blocks[0].blockId).toBe(SEED_TEMPLATES[0].blocks[0].id)
})
