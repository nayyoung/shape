import { useState } from 'react'
import { useAppData } from './hooks/useAppData'
import { SetupScreen } from './screens/SetupScreen'
import { LiveScreen } from './screens/LiveScreen'
import { ReportScreen } from './screens/ReportScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { ErrorFallback } from './components/ErrorFallback'
import { exportData, importData } from './db/transfer'

export default function App() {
  const data = useAppData()
  const [showSettings, setShowSettings] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const shownError = error ?? (data.error ? data.error.message ?? String(data.error) : null)
  if (shownError) return <ErrorFallback message={shownError} />
  if (data.loading) return (
    <div className="frame"><div className="frame-body mono" style={{ textAlign: 'center' }}>SHAPE …</div></div>
  )

  const handleExport = async () => {
    const blob = new Blob([JSON.stringify(await exportData(), null, 2)],
      { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'shape-backup.json'; a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async (file: File) => {
    if (!confirm('Import replaces all data. Continue?')) return
    try {
      await importData(JSON.parse(await file.text()))
      await data.refresh()
      setShowSettings(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'import failed')
    }
  }

  if (showSettings && !data.dueReport) {
    return (
      <>
        <button onClick={() => setShowSettings(false)} className="mono"
          style={{ background: 'none', border: 'none', color: 'var(--muted)', letterSpacing: 1,
            fontSize: 10, padding: '8px 12px' }}>← BACK</button>
        <SettingsScreen
          appState={data.appState} onPatch={data.patchState}
          onExport={handleExport} onImport={handleImport}
        />
      </>
    )
  }

  const screen = data.dueReport ? (
    <ReportScreen report={data.dueReport} onContinue={data.dismissReport} />
  ) : data.dayState === 'LIVE' && data.todayLog ? (
    <LiveScreen log={data.todayLog} onLog={data.logBlock} />
  ) : (
    <SetupScreen
      templates={data.templates} onCommit={data.commit} onSaveTemplate={data.saveTemplate}
    />
  )

  return (
    <>
      {!data.dueReport && (
        <button aria-label="settings" onClick={() => setShowSettings(true)} className="mono"
          style={{ position: 'fixed', top: 10, right: 12, background: 'none', border: 'none',
            color: 'var(--muted)', letterSpacing: 2, fontSize: 10, zIndex: 2 }}>SETTINGS</button>
      )}
      {screen}
    </>
  )
}
