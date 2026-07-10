/// <reference types="vite/client" />
import { expect, test } from 'vitest'

// CR-09 guardrail: exactly one notification surface in the app. Shape is a
// pull model everywhere else; a second scheduled notification would violate
// the spec, so we count call sites and fail if another appears.
const sources = import.meta.glob('../**/*.{ts,tsx}', {
  query: '?raw', import: 'default', eager: true,
}) as Record<string, string>

const production = Object.entries(sources)
  .filter(([path]) => !/\.test\.(ts|tsx)$/.test(path))
  .map(([, code]) => code)

function count(pattern: RegExp): number {
  return production.reduce((n, code) => n + (code.match(pattern)?.length ?? 0), 0)
}

test('exactly one notification is constructed in the codebase', () => {
  expect(count(/new Notification\(/g)).toBe(1)
})

test('scheduleMorningPrompt has a single production call site', () => {
  // Exclude the `function scheduleMorningPrompt(` definition; count invocations.
  expect(count(/(?<!function )scheduleMorningPrompt\(/g)).toBe(1)
})
