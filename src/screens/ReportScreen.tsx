import type { Report } from '../domain/reports'
import { Frame } from '../components/ui/Frame'
import { Action } from '../components/ui/Action'

export function ReportScreen(
  { report, onContinue }: { report: Report; onContinue: () => void },
) {
  const header = report.kind === 'first-light' ? 'First light' : 'This week'
  const counts = Object.entries(report.templateCounts)
    .map(([name, n]) => `${name} ×${n}`).join(', ')

  return (
    <Frame marker="REPORT">
      <h1 className="upper" style={{ fontSize: 24, letterSpacing: '-0.4px', margin: '0 0 14px' }}>{header}</h1>
      <p className="mono upper" style={{ fontSize: 12, margin: '0 0 4px' }}>
        {report.kind === 'first-light'
          ? `${report.daysLogged} days logged`
          : `${report.daysLogged} of 7 days logged`}
      </p>
      {counts && <p className="mono upper muted" style={{ fontSize: 12, margin: 0 }}>{counts}</p>}
      <div style={{ borderTop: '1px solid var(--rule)', marginTop: 12, paddingTop: 12 }}>
        {report.patterns.filter((p) => p.modalChip).map((p) => (
          <p key={p.label} className="upper" style={{ fontSize: 14, letterSpacing: '0.5px', margin: '0 0 6px' }}>
            {p.label}: mostly {p.modalChip}
          </p>
        ))}
      </div>
      <Action variant="primary" arrow onClick={onContinue}>start today</Action>
    </Frame>
  )
}
