import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SetupScreen } from './SetupScreen'
import { SEED_TEMPLATES } from '../domain/seed'

test('commits the chosen template from the picker', async () => {
  const onCommit = vi.fn()
  render(<SetupScreen templates={SEED_TEMPLATES} onCommit={onCommit} onSaveTemplate={() => {}} />)
  await userEvent.click(screen.getAllByRole('button', { name: 'use this shape today' })[0])
  expect(onCommit).toHaveBeenCalledWith(SEED_TEMPLATES[0])
})

test('Edit toggle reveals the template editor for the swiped-to template', async () => {
  render(<SetupScreen templates={SEED_TEMPLATES} onCommit={() => {}} onSaveTemplate={() => {}} />)
  await userEvent.click(screen.getByRole('button', { name: 'edit Low Energy Day' }))
  expect(screen.getByLabelText('template name')).toBeInTheDocument()
  expect(screen.getByLabelText('template name')).toHaveValue('Low Energy Day')
})
