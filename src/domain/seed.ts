import type { Block, Template } from '../types'

const block = (label: string): Block => ({
  id: `${label}-${Math.random().toString(36).slice(2, 9)}`,
  label,
  subActions: [],
})

export const SEED_TEMPLATES: Template[] = [
  { id: 'seed-standard', name: 'Standard', archived: false,
    blocks: ['Morning wash', 'Deep Work', 'Reset', 'Admin'].map(block) },
  { id: 'seed-wash', name: 'Wash', archived: false,
    blocks: ['Morning wash', 'Tidy one surface', 'Admin'].map(block) },
  { id: 'seed-low', name: 'Low Energy Day', archived: false,
    blocks: ['Morning wash', 'One small thing', 'Rest'].map(block) },
]
