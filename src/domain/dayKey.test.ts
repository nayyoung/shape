import { dayKey } from './dayKey'

test('after rollover hour, key is that calendar day', () => {
  expect(dayKey(new Date(2026, 6, 9, 9, 0), 4)).toBe('2026-07-09')
})

test('before rollover hour, key rolls back to previous day', () => {
  expect(dayKey(new Date(2026, 6, 9, 2, 30), 4)).toBe('2026-07-08')
})

test('exactly at rollover hour counts as the new day', () => {
  expect(dayKey(new Date(2026, 6, 9, 4, 0), 4)).toBe('2026-07-09')
})

test('pads month and day', () => {
  expect(dayKey(new Date(2026, 0, 5, 12, 0), 4)).toBe('2026-01-05')
})
