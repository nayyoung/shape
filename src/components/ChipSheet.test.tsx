import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChipSheet } from './ChipSheet'

const block = { blockId: 'b1', label: 'Deep Work', chips: [] as never[] }

test('toggles chips and saves selection', async () => {
  const onSave = vi.fn()
  render(<ChipSheet block={block} onSave={onSave} />)
  await userEvent.click(screen.getByRole('button', { name: 'dragged' }))
  await userEvent.click(screen.getByRole('button', { name: 'swapped' }))
  await userEvent.click(screen.getByRole('button', { name: 'swapped' })) // toggle off
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  expect(onSave).toHaveBeenCalledWith(['dragged'], undefined)
})

test('optional note is revealed and submitted', async () => {
  const onSave = vi.fn()
  render(<ChipSheet block={block} onSave={onSave} />)
  await userEvent.click(screen.getByRole('button', { name: /add a word/i }))
  await userEvent.type(screen.getByRole('textbox'), 'noisy')
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  expect(onSave).toHaveBeenCalledWith([], 'noisy')
})
