import { useState } from 'react'
import type { Chip, DayLog } from '../types'
import { Frame } from '../components/ui/Frame'
import { ChipSheet } from '../components/ChipSheet'

export function LiveScreen(
  { log, onLog }: { log: DayLog; onLog: (blockId: string, chips: Chip[], note?: string) => void },
) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = log.blocks.find((b) => b.blockId === openId)

  const marker = (
    <>
      <span className="live-dot" aria-hidden="true">●</span> LIVE ·{' '}
      <span className="tname">{log.templateName}</span>
    </>
  )

  if (open) {
    return (
      <Frame marker={marker}>
        <ChipSheet
          block={open}
          onSave={(chips, note) => { onLog(open.blockId, chips, note); setOpenId(null) }}
        />
      </Frame>
    )
  }

  return (
    <Frame marker={marker}>
      <div style={{ borderBottom: '2px solid var(--ink)' }}>
        {log.blocks.map((b, i) => (
          <div key={b.blockId} className="ruled-row">
            <span className="row-marker">{String(i + 1).padStart(2, '0')}</span>
            <button className="row-body upper" style={{ textAlign: 'left', background: 'none', border: 'none', alignSelf: 'stretch', width: '100%' }}
              onClick={() => setOpenId(b.blockId)}>{b.label}</button>
          </div>
        ))}
      </div>
    </Frame>
  )
}
