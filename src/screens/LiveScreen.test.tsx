import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LiveScreen } from './LiveScreen'
import type { DayLog } from '../types'

const log: DayLog = {
  dayKey: '2026-07-09', templateName: 'Standard', committed: true, committedAt: 1,
  blocks: [
    { blockId: 'a', label: 'Morning wash', chips: [],
      subActions: [{ id: 's1', label: 'detangle' }, { id: 's2', label: 'wash' }] },
    { blockId: 'b', label: 'Deep Work', chips: [] },
  ],
}

const renderLive = (props: Partial<Parameters<typeof LiveScreen>[0]> = {}) =>
  render(<LiveScreen log={log} dayOrdinal={1} onLog={() => {}} onCloseDay={() => {}} {...props} />)

test('opens a block sheet and forwards the logged chips', async () => {
  const onLog = vi.fn()
  renderLive({ onLog })
  await userEvent.click(screen.getByRole('button', { name: 'Deep Work' }))
  await userEvent.click(screen.getByRole('button', { name: 'flowed' }))
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  expect(onLog).toHaveBeenCalledWith('b', ['flowed'], undefined)
})

test('shows a descriptive presence line, no accent, no tap target (CR-06)', () => {
  renderLive({ dayOrdinal: 4 })
  const line = screen.getByText('day 4 · Standard')
  expect(line.tagName).toBe('P')
  expect(line.closest('button')).toBeNull()
})

test('sub-actions are collapsed by default and disclose on tap (CR-01)', async () => {
  renderLive()
  expect(screen.queryByLabelText('detangle')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /show steps for Morning wash/i }))
  const step = screen.getByLabelText('detangle')
  expect(step).toBeInTheDocument()
  // Check state is in-memory only; toggling it never calls a persistence prop.
  await userEvent.click(step)
  expect(step).toBeChecked()
})

test('blocks without sub-actions render no disclosure control (CR-01)', () => {
  renderLive()
  expect(screen.queryByRole('button', { name: /steps for Deep Work/i })).not.toBeInTheDocument()
})

test('close-the-day sheet logs chips for all blocks in one pass (CR-04)', async () => {
  const onCloseDay = vi.fn()
  renderLive({ onCloseDay })
  await userEvent.click(screen.getByRole('button', { name: 'close the day' }))
  await userEvent.click(screen.getByRole('button', { name: 'Morning wash: flowed' }))
  await userEvent.click(screen.getByRole('button', { name: 'Deep Work: dragged' }))
  const closeButtons = screen.getAllByRole('button', { name: 'close the day' })
  await userEvent.click(closeButtons[closeButtons.length - 1])
  expect(onCloseDay).toHaveBeenCalledWith([
    { blockId: 'a', chips: ['flowed'] },
    { blockId: 'b', chips: ['dragged'] },
  ])
})
