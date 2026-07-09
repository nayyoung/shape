import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { ensureSeeded, listTemplates, saveTemplate } from './templates'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

test('ensureSeeded plants exactly the three defaults once', async () => {
  await ensureSeeded()
  await ensureSeeded()
  const names = (await listTemplates()).map((t) => t.name)
  expect(names).toEqual(['Standard', 'Wash', 'Low Energy Day'])
})

test('saveTemplate upserts and listTemplates hides archived', async () => {
  await ensureSeeded()
  const [first] = await listTemplates()
  await saveTemplate({ ...first, name: 'Renamed' })
  await saveTemplate({ ...first, id: 'x', name: 'Gone', archived: true })
  const names = (await listTemplates()).map((t) => t.name)
  expect(names).toContain('Renamed')
  expect(names).not.toContain('Gone')
})
