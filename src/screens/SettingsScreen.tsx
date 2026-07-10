import { useState, useEffect } from 'react'
import type { AppState } from '../types'
import { Frame } from '../components/ui/Frame'
import { RuledRow } from '../components/ui/RuledRow'
import { Action } from '../components/ui/Action'

export function SettingsScreen(
  { appState, onPatch, onExport, onImport }:
  { appState: AppState; onPatch: (p: Partial<AppState>) => void;
    onExport: () => void; onImport: (file: File) => void },
) {
  const [hour, setHour] = useState(appState.dayRolloverHour)
  useEffect(() => { setHour(appState.dayRolloverHour) }, [appState.dayRolloverHour])

  const numStyle: React.CSSProperties = {
    width: 56, background: 'none', border: '1px solid var(--rule)',
    color: 'var(--ink)', font: 'inherit', fontFamily: 'var(--mono)', padding: '6px 8px', textAlign: 'center',
  }

  return (
    <Frame marker="SETTINGS">
      <RuledRow right={
        <input id="rollover-hour" type="number" min={0} max={23} value={hour} style={numStyle}
          onChange={(e) => { setHour(Number(e.target.value)); onPatch({ dayRolloverHour: Number(e.target.value) }) }} />
      }>
        <label htmlFor="rollover-hour">Rollover hour</label>
      </RuledRow>

      <RuledRow right={
        <input type="checkbox" disabled checked={appState.notificationsEnabled} readOnly />
      }>
        <span className="faint">Daily reminder (coming soon)</span>
      </RuledRow>

      <Action variant="neutral" onClick={onExport}>Export my data</Action>

      <div style={{ marginTop: 12 }}>
        <label className="upper mono" style={{ fontSize: 11, letterSpacing: 1 }}>Import
          <input type="file" accept="application/json" style={{ display: 'block', marginTop: 6 }}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f) }} />
        </label>
      </div>
      <p className="muted" style={{ fontSize: 13 }}>Import replaces all data — export a backup first.</p>
    </Frame>
  )
}
