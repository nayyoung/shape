import { useState } from 'react'
import type { Chip, DayLog } from '../types'
import { ChipSheet } from '../components/ChipSheet'

export function LiveScreen(
  { log, onLog }: { log: DayLog; onLog: (blockId: string, chips: Chip[], note?: string) => void },
) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = log.blocks.find((b) => b.blockId === openId)

  if (open) {
    return (
      <main style={{ padding: '1.5rem' }}>
        <ChipSheet
          block={open}
          onSave={(chips, note) => { onLog(open.blockId, chips, note); setOpenId(null) }}
        />
      </main>
    )
  }

  return (
    <main style={{ padding: '1.5rem' }}>
      <h1>{log.templateName}</h1>
      <ol>
        {log.blocks.map((b) => (
          <li key={b.blockId}>
            <button onClick={() => setOpenId(b.blockId)}>{b.label}</button>
          </li>
        ))}
      </ol>
    </main>
  )
}
