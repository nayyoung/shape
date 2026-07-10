import { useEffect, useState } from 'react'
import { useAppData } from './hooks/useAppData'
import { SetupScreen } from './screens/SetupScreen'
import { LiveScreen } from './screens/LiveScreen'
import { ReportScreen } from './screens/ReportScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { ErrorFallback } from './components/ErrorFallback'
import { exportData, importData } from './db/transfer'
import { listAutoBackups, restoreAutoBackup } from './db/backup'
import { scheduleMorningPrompt } from './notifications/morningPrompt'

export default function App() {
  const data = useAppData()
  const [showSettings, setShowSettings] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The one and only notification surface (CR-09): a single daily morning
  // prompt, cancelled the moment the day is committed.
  const { notificationsEnabled, reminderTime } = data.appState
  const committed = data.dayState === 'LIVE'
  useEffect(() => scheduleMorningPrompt(
    { enabled: notificationsEnabled, reminderTime, committed }),
    [notificationsEnabled, reminderTime, committed])

  const shownError = error ?? (data.error ? data.error.message ?? String(data.error) : null)
  if (shownError) return <ErrorFallback message={shownError} />
  if (data.loading) return <main style={{ padding: '1.5rem' }}>…</main>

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
        <button onClick={() => setShowSettings(false)}>← back</button>
        <SettingsScreen
          appState={data.appState} onPatch={data.patchState}
          onExport={handleExport} onImport={handleImport}
          listBackups={listAutoBackups}
          onRestore={async (id) => {
            if (!confirm('Restore replaces all data with this backup. Continue?')) return
            try {
              await restoreAutoBackup(id)
              await data.refresh()
              setShowSettings(false)
            } catch (e) {
              setError(e instanceof Error ? e.message : 'restore failed')
            }
          }}
        />
      </>
    )
  }

  const screen = data.dueReport ? (
    <ReportScreen report={data.dueReport} onContinue={data.dismissReport} />
  ) : data.dayState === 'LIVE' && data.todayLog ? (
    <LiveScreen
      log={data.todayLog} dayOrdinal={data.dayOrdinal}
      onLog={data.logBlock} onCloseDay={data.closeDay}
    />
  ) : (
    <SetupScreen
      templates={data.templates} onCommit={data.commit} onSaveTemplate={data.saveTemplate}
    />
  )

  return (
    <>
      {!data.dueReport && (
        <button style={{ position: 'fixed', top: 8, right: 8 }}
          aria-label="settings" onClick={() => setShowSettings(true)}>⚙</button>
      )}
      {screen}
    </>
  )
}
