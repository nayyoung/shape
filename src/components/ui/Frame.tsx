import type { ReactNode } from 'react'

export function Frame({ marker, children }: { marker: ReactNode; children: ReactNode }) {
  return (
    <div className="frame">
      <header className="headerband">
        <span className="brand">SHAPE</span>
        <span className="marker">{marker}</span>
      </header>
      <div className="frame-body">{children}</div>
    </div>
  )
}
