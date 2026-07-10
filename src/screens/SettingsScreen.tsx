import { useState, useEffect } from 'react'
import type { AppState } from '../types'
import type { BackupRow } from '../db/db'

export function SettingsScreen(
  { appState, onPatch, onExport, onImport, listBackups, onRestore }:
  { appState: AppState; onPatch: (p: Partial<AppState>) => void;
    onExport: () => void; onImport: (file: File) => void;
    listBackups?: () => Promise<BackupRow[]>; onRestore?: (id: number) => void },
) {
  const [hour, setHour] = useState(appState.dayRolloverHour)
  useEffect(() => { setHour(appState.dayRolloverHour) }, [appState.dayRolloverHour])

  const [backups, setBackups] = useState<BackupRow[]>([])
  useEffect(() => { if (listBackups) void listBackups().then(setBackups) }, [listBackups])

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
        Morning prompt
        <input
          type="checkbox" checked={appState.notificationsEnabled}
          onChange={(e) => onPatch({ notificationsEnabled: e.target.checked })}
        />
      </label>
      {appState.notificationsEnabled && (
        <>
          <label>
            Prompt time
            <input
              type="time" value={appState.reminderTime ?? '07:00'}
              onChange={(e) => onPatch({ reminderTime: e.target.value })}
            />
          </label>
          <p className="hint">
            One quiet prompt — “What shape is today?” — on days you haven’t set yet.
            On iOS, add Shape to your Home Screen; if prompts don’t arrive, a Shortcuts
            automation at this time is the reliable fallback.
          </p>
        </>
      )}
      <button onClick={onExport}>Export my data</button>
      <label>
        Import
        <input
          type="file" accept="application/json"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f) }}
        />
      </label>
      <p>Import replaces all data — export a backup first.</p>
      {onRestore && (
        <section aria-label="automatic backups">
          <h2>Automatic backups</h2>
          {backups.length === 0 ? (
            <p className="hint">A snapshot is saved each time a report arrives.</p>
          ) : (
            <ul>
              {backups.map((b) => (
                <li key={b.id}>
                  <button onClick={() => onRestore(b.id!)}>Restore {b.dayKey}</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  )
}
