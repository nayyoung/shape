import { test, expect } from 'vitest'
import { CHIPS } from './chips'
import { SEED_TEMPLATES } from './seed'

test('chip vocabulary is exactly the five fixed descriptors, in order', () => {
  expect(CHIPS).toEqual(['flowed', 'dragged', 'swapped', "didn't start", 'interrupted'])
})

test('seed templates are the three named defaults with ordered blocks', () => {
  expect(SEED_TEMPLATES.map((t) => t.name)).toEqual(['Standard', 'Wash', 'Low Energy Day'])
  const standard = SEED_TEMPLATES[0]
  expect(standard.blocks.map((b) => b.label)).toEqual([
    'Morning wash', 'Deep Work', 'Reset', 'Admin',
  ])
  expect(standard.blocks.every((b) => b.id.length > 0)).toBe(true)
  expect(SEED_TEMPLATES.every((t) => t.archived === false)).toBe(true)
})
