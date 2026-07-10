import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TemplateEditor, MAX_BLOCKS } from './TemplateEditor'
import type { Template } from '../types'

const tmpl: Template = { id: 't1', name: 'Standard', archived: false,
  blocks: [
    { id: 'a', label: 'Morning wash', subActions: [] },
    { id: 'b', label: 'Deep Work', subActions: [] },
  ] }

test('adds a block using injected id generator', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'new1'} />)
  await userEvent.click(screen.getByRole('button', { name: /add block/i }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [...tmpl.blocks, { id: 'new1', label: '', subActions: [] }],
  }))
})

test('moves a block up', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'x'} />)
  await userEvent.click(screen.getByRole('button', { name: 'move Deep Work up' }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [
      { id: 'b', label: 'Deep Work', subActions: [] },
      { id: 'a', label: 'Morning wash', subActions: [] },
    ],
  }))
})

test('removes a block', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'x'} />)
  await userEvent.click(screen.getByRole('button', { name: 'remove Morning wash' }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [{ id: 'b', label: 'Deep Work', subActions: [] }],
  }))
})

test('caps blocks at five with calm copy and no add control (CR-04)', () => {
  const full: Template = { id: 't2', name: 'Full', archived: false,
    blocks: Array.from({ length: MAX_BLOCKS }, (_, i) =>
      ({ id: `b${i}`, label: `Block ${i}`, subActions: [] })) }
  render(<TemplateEditor template={full} onChange={() => {}} />)
  expect(screen.queryByRole('button', { name: /add block/i })).not.toBeInTheDocument()
  expect(screen.getByText(/five blocks is the most/i)).toBeInTheDocument()
})

test('adds a sub-action to a block (CR-01)', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'step1'} />)
  // One "add step" button per block; the first belongs to Morning wash.
  await userEvent.click(screen.getAllByRole('button', { name: 'add step' })[0])
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [
      { id: 'a', label: 'Morning wash', subActions: [{ id: 'step1', label: '' }] },
      { id: 'b', label: 'Deep Work', subActions: [] },
    ],
  }))
})
