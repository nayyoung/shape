import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LiveScreen } from './LiveScreen'
import type { DayLog } from '../types'

const log: DayLog = {
  dayKey: '2026-07-09', templateName: 'Standard', committed: true, committedAt: 1,
  blocks: [
    { blockId: 'a', label: 'Morning wash', chips: [] },
    { blockId: 'b', label: 'Deep Work', chips: [] },
  ],
}

test('opens a block sheet and forwards the logged chips', async () => {
  const onLog = vi.fn()
  render(<LiveScreen log={log} onLog={onLog} />)
  await userEvent.click(screen.getByRole('button', { name: /Deep Work/ }))
  await userEvent.click(screen.getByRole('button', { name: 'flowed' }))
  await userEvent.click(screen.getByRole('button', { name: /save/i }))
  expect(onLog).toHaveBeenCalledWith('b', ['flowed'], undefined)
})
