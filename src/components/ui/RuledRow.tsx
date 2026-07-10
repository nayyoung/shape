import type { ReactNode } from 'react'

export function RuledRow(
  { marker, children, right }: { marker?: ReactNode; children: ReactNode; right?: ReactNode },
) {
  return (
    <div className="ruled-row">
      {marker !== undefined && <span className="row-marker">{marker}</span>}
      <span className="row-body">{children}</span>
      {right && <span className="row-right">{right}</span>}
    </div>
  )
}
