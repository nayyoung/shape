import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsScreen } from './SettingsScreen'
import type { AppState } from '../types'

const base = { id: 1 as const, lastReportDate: null, firstLightShown: false,
  notificationsEnabled: false, reminderTime: null }

const appState: AppState = { id: 1, dayRolloverHour: 4, lastReportDate: null,
  firstLightShown: false, notificationsEnabled: false, reminderTime: null }

test('changing rollover hour patches state', async () => {
  const onPatch = vi.fn()
  render(<SettingsScreen appState={appState} onPatch={onPatch}
    onExport={() => {}} onImport={() => {}} />)
  const input = screen.getByLabelText(/rollover hour/i)
  await userEvent.clear(input)
  await userEvent.type(input, '6')
  expect(onPatch).toHaveBeenCalledWith({ dayRolloverHour: 6 })
})

test('export button triggers export; warning text is shown', async () => {
  const onExport = vi.fn()
  render(<SettingsScreen appState={appState} onPatch={() => {}}
    onExport={onExport} onImport={() => {}} />)
  await userEvent.click(screen.getByRole('button', { name: /export/i }))
  expect(onExport).toHaveBeenCalled()
  expect(screen.getByText(/import replaces all data/i)).toBeInTheDocument()
})

test('reflects external appState changes (e.g. after import)', () => {
  const { rerender } = render(<SettingsScreen appState={{ ...base, dayRolloverHour: 4 }} onPatch={() => {}} onExport={() => {}} onImport={() => {}} />)
  expect(screen.getByLabelText(/rollover hour/i)).toHaveValue(4)
  rerender(<SettingsScreen appState={{ ...base, dayRolloverHour: 7 }} onPatch={() => {}} onExport={() => {}} onImport={() => {}} />)
  expect(screen.getByLabelText(/rollover hour/i)).toHaveValue(7)
})
