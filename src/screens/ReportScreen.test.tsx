import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReportScreen } from './ReportScreen'
import type { Report } from '../domain/reports'

const report: Report = {
  kind: 'weekly', daysLogged: 5,
  templateCounts: { Standard: 4, Wash: 2, 'Low Energy Day': 1 },
  patterns: [{ label: 'Deep Work', modalChip: 'dragged' }, { label: 'Morning wash', modalChip: 'flowed' }],
}

test('renders counts and patterns with weekly header', () => {
  render(<ReportScreen report={report} onContinue={() => {}} />)
  expect(screen.getByText('This week')).toBeInTheDocument()
  expect(screen.getByText(/5 of 7 days logged/)).toBeInTheDocument()
  expect(screen.getByText(/Standard ×4/)).toBeInTheDocument()
  expect(screen.getByText(/Deep Work: mostly dragged/)).toBeInTheDocument()
})

test('first-light header and continue button', async () => {
  const onContinue = vi.fn()
  render(<ReportScreen report={{ ...report, kind: 'first-light', daysLogged: 3 }} onContinue={onContinue} />)
  expect(screen.getByText('First light')).toBeInTheDocument()
  const daysLogged = screen.getByText(/days logged/)
  expect(daysLogged).toHaveTextContent('3 days logged')
  expect(daysLogged).not.toHaveTextContent(/of 7/)
  await userEvent.click(screen.getByRole('button', { name: /start today/i }))
  expect(onContinue).toHaveBeenCalled()
})
