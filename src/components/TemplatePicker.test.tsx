import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TemplatePicker } from './TemplatePicker'
import { SEED_TEMPLATES } from '../domain/seed'

test('shows each template with numbered ordered blocks', () => {
  render(<TemplatePicker templates={SEED_TEMPLATES} onCommit={() => {}} />)
  expect(screen.getByText('Standard')).toBeInTheDocument()
  expect(screen.getByText('Low Energy Day')).toBeInTheDocument()
  expect(screen.getAllByText('Morning wash').length).toBeGreaterThan(0)
  expect(screen.getAllByText('01').length).toBeGreaterThan(0)
})

test('commit button uses exact copy and passes the template', async () => {
  const onCommit = vi.fn()
  render(<TemplatePicker templates={SEED_TEMPLATES} onCommit={onCommit} />)
  const buttons = screen.getAllByRole('button', { name: 'use this shape today' })
  await userEvent.click(buttons[0])
  expect(onCommit).toHaveBeenCalledWith(SEED_TEMPLATES[0])
})

test('clicking a specific card\'s edit button calls onEdit with that template', async () => {
  const onEdit = vi.fn()
  render(<TemplatePicker templates={SEED_TEMPLATES} onCommit={() => {}} onEdit={onEdit} />)
  const lowEnergy = SEED_TEMPLATES.find((t) => t.name === 'Low Energy Day')!
  await userEvent.click(screen.getByRole('button', { name: 'edit Low Energy Day' }))
  expect(onEdit).toHaveBeenCalledWith(lowEnergy)
  expect(onEdit).not.toHaveBeenCalledWith(SEED_TEMPLATES[0])
})
