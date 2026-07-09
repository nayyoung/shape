import type { Template } from '../types'
import { SEED_TEMPLATES } from '../domain/seed'
import { db } from './db'

export async function ensureSeeded(): Promise<void> {
  const count = await db.templates.count()
  if (count === 0) await db.templates.bulkPut(SEED_TEMPLATES)
}

export async function listTemplates(): Promise<Template[]> {
  const all = await db.templates.toArray()
  const nonArchived = all.filter((t) => !t.archived)
  // Sort by seed order to maintain stable order
  const seedOrder = SEED_TEMPLATES.map((t) => t.id)
  return nonArchived.sort((a, b) => {
    const aIdx = seedOrder.indexOf(a.id)
    const bIdx = seedOrder.indexOf(b.id)
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx
    if (aIdx !== -1) return -1
    if (bIdx !== -1) return 1
    return a.id.localeCompare(b.id)
  })
}

export async function saveTemplate(t: Template): Promise<void> {
  await db.templates.put(t)
}

export async function deleteTemplate(id: string): Promise<void> {
  await db.templates.delete(id)
}
