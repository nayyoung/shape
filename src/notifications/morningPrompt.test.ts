import { expect, test, vi } from 'vitest'
import {
  parseReminderTime, nextReminderDelayMs, scheduleMorningPrompt, MORNING_PROMPT_TITLE,
} from './morningPrompt'

test('parseReminderTime accepts HH:MM and rejects nonsense', () => {
  expect(parseReminderTime('07:30')).toEqual({ hh: 7, mm: 30 })
  expect(parseReminderTime('7:05')).toEqual({ hh: 7, mm: 5 })
  expect(parseReminderTime('24:00')).toBeNull()
  expect(parseReminderTime('nope')).toBeNull()
  expect(parseReminderTime(null)).toBeNull()
})

test('nextReminderDelayMs targets today if still ahead, else tomorrow', () => {
  const at = (h: number, m: number) => new Date(2026, 6, 9, h, m)
  expect(nextReminderDelayMs(at(6, 0), 7, 0)).toBe(60 * 60 * 1000)
  expect(nextReminderDelayMs(at(8, 0), 7, 0)).toBe(23 * 60 * 60 * 1000)
})

const deps = () => {
  const setTimer = vi.fn((_cb: () => void, _ms: number) => 42)
  const clearTimer = vi.fn()
  const showNotification = vi.fn()
  const requestPermission = vi.fn()
  return {
    setTimer, clearTimer, showNotification, requestPermission,
    now: () => new Date(2026, 6, 9, 6, 0),
  }
}

test('schedules one timer that fires the single prompt (CR-09)', () => {
  const d = deps()
  scheduleMorningPrompt({ enabled: true, reminderTime: '07:00', committed: false }, d)
  expect(d.setTimer).toHaveBeenCalledTimes(1)
  expect(d.setTimer.mock.calls[0][1]).toBe(60 * 60 * 1000)
  // Run the scheduled callback: it shows exactly the morning prompt.
  d.setTimer.mock.calls[0][0]()
  expect(d.showNotification).toHaveBeenCalledWith(MORNING_PROMPT_TITLE, expect.objectContaining({
    data: { deepLink: 'setup' },
  }))
})

test('a committed day suppresses the prompt entirely (CR-09)', () => {
  const d = deps()
  const cancel = scheduleMorningPrompt({ enabled: true, reminderTime: '07:00', committed: true }, d)
  expect(d.setTimer).not.toHaveBeenCalled()
  cancel() // safe noop
  expect(d.clearTimer).not.toHaveBeenCalled()
})

test('disabled or unconfigured schedules nothing (CR-09)', () => {
  const d = deps()
  scheduleMorningPrompt({ enabled: false, reminderTime: '07:00', committed: false }, d)
  scheduleMorningPrompt({ enabled: true, reminderTime: null, committed: false }, d)
  expect(d.setTimer).not.toHaveBeenCalled()
})

test('cleanup cancels the pending timer (CR-09)', () => {
  const d = deps()
  const cancel = scheduleMorningPrompt({ enabled: true, reminderTime: '07:00', committed: false }, d)
  cancel()
  expect(d.clearTimer).toHaveBeenCalledWith(42)
})
