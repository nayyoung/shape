import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TemplateEditor } from './TemplateEditor'
import type { Template } from '../types'

const tmpl: Template = { id: 't1', name: 'Standard', archived: false,
  blocks: [{ id: 'a', label: 'Morning wash' }, { id: 'b', label: 'Deep Work' }] }

test('adds a block using injected id generator', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'new1'} />)
  await userEvent.click(screen.getByRole('button', { name: /add block/i }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [...tmpl.blocks, { id: 'new1', label: '' }],
  }))
})

test('moves a block up', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'x'} />)
  await userEvent.click(screen.getByRole('button', { name: 'move Deep Work up' }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [{ id: 'b', label: 'Deep Work' }, { id: 'a', label: 'Morning wash' }],
  }))
})

test('removes a block', async () => {
  const onChange = vi.fn()
  render(<TemplateEditor template={tmpl} onChange={onChange} makeId={() => 'x'} />)
  await userEvent.click(screen.getByRole('button', { name: 'remove Morning wash' }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    blocks: [{ id: 'b', label: 'Deep Work' }],
  }))
})
