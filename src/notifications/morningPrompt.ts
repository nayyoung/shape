// CR-09 — the sole notification surface in the app. One local prompt per day at
// a user-set time ("What shape is today?"), deep-linking to SETUP. It is
// suppressed once the day is committed, and gated on the notificationsEnabled
// flag. No other notification is scheduled anywhere (pull-only elsewhere).

export const MORNING_PROMPT_TITLE = 'What shape is today?'

export function parseReminderTime(value: string | null): { hh: number; mm: number } | null {
  if (!value) return null
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!m) return null
  const hh = Number(m[1]); const mm = Number(m[2])
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null
  return { hh, mm }
}

/** Milliseconds from `now` until the next occurrence of hh:mm (today or tomorrow). */
export function nextReminderDelayMs(now: Date, hh: number, mm: number): number {
  const t = new Date(now.getTime())
  t.setHours(hh, mm, 0, 0)
  if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 1)
  return t.getTime() - now.getTime()
}

export interface MorningPromptDeps {
  now?: () => Date
  requestPermission?: () => void
  showNotification?: (title: string, options?: NotificationOptions) => void
  setTimer?: (cb: () => void, ms: number) => number
  clearTimer?: (id: number) => void
}

function defaultShow(title: string, options?: NotificationOptions): void {
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification(title, options)
  }
}

function defaultRequest(): void {
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    void Notification.requestPermission()
  }
}

/**
 * Schedule the morning prompt. Returns a cleanup that cancels the pending timer.
 * Does nothing (and schedules nothing) when disabled, unconfigured, or when the
 * day is already committed — so a committed day is never interrupted.
 */
export function scheduleMorningPrompt(
  opts: { enabled: boolean; reminderTime: string | null; committed: boolean },
  deps: MorningPromptDeps = {},
): () => void {
  const noop = () => {}
  const parsed = parseReminderTime(opts.reminderTime)
  if (!opts.enabled || !parsed || opts.committed) return noop

  const now = deps.now ?? (() => new Date())
  const show = deps.showNotification ?? defaultShow
  const request = deps.requestPermission ?? defaultRequest
  const setTimer = deps.setTimer ?? ((cb, ms) => (setTimeout(cb, ms) as unknown as number))
  const clearTimer = deps.clearTimer ?? ((id) => clearTimeout(id))

  request()
  const delay = nextReminderDelayMs(now(), parsed.hh, parsed.mm)
  const id = setTimer(() => {
    show(MORNING_PROMPT_TITLE, { tag: 'morning-prompt', data: { deepLink: 'setup' } })
  }, delay)

  return () => clearTimer(id)
}
