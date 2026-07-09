import type { Report } from '../domain/reports'

export function ReportScreen(
  { report, onContinue }: { report: Report; onContinue: () => void },
) {
  const header = report.kind === 'first-light' ? 'First light' : 'This week'
  const counts = Object.entries(report.templateCounts)
    .map(([name, n]) => `${name} ×${n}`).join(', ')

  return (
    <main style={{ padding: '1.5rem' }}>
      <h1>{header}</h1>
      <p>
        {report.kind === 'first-light'
          ? `${report.daysLogged} days logged`
          : `${report.daysLogged} of 7 days logged`}
      </p>
      {counts && <p>{counts}</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {report.patterns
          .filter((p) => p.modalChip)
          .map((p) => <li key={p.label}>{p.label}: mostly {p.modalChip}</li>)}
      </ul>
      <button onClick={onContinue}>start today</button>
    </main>
  )
}
