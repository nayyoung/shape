import { useState } from 'react'
import type { Chip, DayLog, LoggedBlock } from '../types'
import { CHIPS } from '../domain/chips'
import { ChipSheet } from '../components/ChipSheet'

export interface CloseEntry { blockId: string; chips: Chip[]; note?: string }

export function LiveScreen(
  { log, dayOrdinal, onLog, onCloseDay }: {
    log: DayLog
    dayOrdinal: number
    onLog: (blockId: string, chips: Chip[], note?: string) => void
    onCloseDay: (entries: CloseEntry[]) => void
  },
) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  // Disclosure and check state are in-memory only: every day starts collapsed,
  // nothing here is persisted or reported (CR-01).
  const [openSteps, setOpenSteps] = useState<Set<string>>(new Set())
  const [checked, setChecked] = useState<Set<string>>(new Set())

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

  if (closing) {
    return (
      <main style={{ padding: '1.5rem' }}>
        <CloseDaySheet
          blocks={log.blocks}
          onSave={(entries) => { onCloseDay(entries); setClosing(false) }}
          onCancel={() => setClosing(false)}
        />
      </main>
    )
  }

  const toggleSteps = (id: string) => setOpenSteps((s) => {
    const next = new Set(s)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })
  const toggleCheck = (id: string) => setChecked((s) => {
    const next = new Set(s)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })

  return (
    <main style={{ padding: '1.5rem' }}>
      <p className="presence">day {dayOrdinal} · {log.templateName}</p>
      <h1>{log.templateName}</h1>
      <ol>
        {log.blocks.map((b) => {
          const steps = b.subActions ?? []
          const stepsOpen = openSteps.has(b.blockId)
          return (
            <li key={b.blockId}>
              <button onClick={() => setOpenId(b.blockId)}>{b.label}</button>
              {steps.length > 0 && (
                <button
                  aria-expanded={stepsOpen}
                  aria-label={`${stepsOpen ? 'hide' : 'show'} steps for ${b.label}`}
                  onClick={() => toggleSteps(b.blockId)}
                >
                  {stepsOpen ? 'steps ▾' : 'steps ▸'}
                </button>
              )}
              {stepsOpen && steps.length > 0 && (
                <ul className="substeps">
                  {steps.map((s) => (
                    <li key={s.id}>
                      <label>
                        <input
                          type="checkbox" checked={checked.has(s.id)}
                          onChange={() => toggleCheck(s.id)}
                        />
                        {s.label}
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
      <button className="close-day" onClick={() => setClosing(true)}>close the day</button>
    </main>
  )
}

function CloseDaySheet(
  { blocks, onSave, onCancel }: {
    blocks: LoggedBlock[]
    onSave: (entries: CloseEntry[]) => void
    onCancel: () => void
  },
) {
  const [chipsByBlock, setChipsByBlock] = useState<Record<string, Chip[]>>(
    () => Object.fromEntries(blocks.map((b) => [b.blockId, b.chips])),
  )
  const toggle = (blockId: string, chip: Chip) => setChipsByBlock((m) => {
    const cur = m[blockId] ?? []
    return { ...m, [blockId]: cur.includes(chip) ? cur.filter((c) => c !== chip) : [...cur, chip] }
  })

  return (
    <div>
      <h2>Close the day</h2>
      <p className="hint">A quiet pass over the day. Set what fits; leave the rest.</p>
      <ol>
        {blocks.map((b) => (
          <li key={b.blockId}>
            <h3>{b.label}</h3>
            <div>
              {CHIPS.map((chip) => (
                <button
                  key={chip} aria-label={`${b.label}: ${chip}`}
                  aria-pressed={(chipsByBlock[b.blockId] ?? []).includes(chip)}
                  onClick={() => toggle(b.blockId, chip)}
                >
                  {chip}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <button onClick={onCancel}>back</button>
      <button
        className="close-day"
        onClick={() => onSave(blocks.map((b) => ({ blockId: b.blockId, chips: chipsByBlock[b.blockId] ?? [] })))}
      >
        close the day
      </button>
    </div>
  )
}
