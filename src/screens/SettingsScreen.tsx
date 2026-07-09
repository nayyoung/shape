import { useState, useEffect } from 'react'
import type { AppState } from '../types'

export function SettingsScreen(
  { appState, onPatch, onExport, onImport }:
  { appState: AppState; onPatch: (p: Partial<AppState>) => void;
    onExport: () => void; onImport: (file: File) => void },
) {
  const [hour, setHour] = useState(appState.dayRolloverHour)
  useEffect(() => { setHour(appState.dayRolloverHour) }, [appState.dayRolloverHour])
  return (
    <main style={{ padding: '1.5rem' }}>
      <h1>Settings</h1>
      <label>
        Rollover hour
        <input
          type="number" min={0} max={23} value={hour}
          onChange={(e) => { setHour(Number(e.target.value)); onPatch({ dayRolloverHour: Number(e.target.value) }) }}
        />
      </label>
      <label>
        Daily reminder (coming soon)
        <input type="checkbox" disabled checked={appState.notificationsEnabled} readOnly />
      </label>
      <button onClick={onExport}>Export my data</button>
      <label>
        Import
        <input
          type="file" accept="application/json"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f) }}
        />
      </label>
      <p>Import replaces all data — export a backup first.</p>
    </main>
  )
}
