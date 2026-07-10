import { useState } from 'react'
import type { Chip, LoggedBlock } from '../types'
import { CHIPS } from '../domain/chips'
import { Action } from './ui/Action'
import { ChipTag } from './ui/ChipTag'

export function ChipSheet(
  { block, onSave }: { block: LoggedBlock; onSave: (chips: Chip[], note?: string) => void },
) {
  const [selected, setSelected] = useState<Chip[]>(block.chips)
  const [noteOpen, setNoteOpen] = useState(Boolean(block.note))
  const [note, setNote] = useState(block.note ?? '')

  const toggle = (chip: Chip) =>
    setSelected((s) => (s.includes(chip) ? s.filter((c) => c !== chip) : [...s, chip]))

  return (
    <div>
      <h2 className="upper" style={{ fontSize: 20, letterSpacing: '-0.3px' }}>{block.label}</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
        {CHIPS.map((chip) => (
          <ChipTag key={chip} selected={selected.includes(chip)} onClick={() => toggle(chip)}>
            {chip}
          </ChipTag>
        ))}
      </div>
      <div style={{ borderTop: '1px solid var(--rule)', marginTop: 12, paddingTop: 10 }}>
        {noteOpen ? (
          <input aria-label="note" value={note} onChange={(e) => setNote(e.target.value)}
            style={{ width: '100%', background: 'none', border: 'none',
              borderBottom: '1px solid var(--rule)', color: 'var(--ink)', font: 'inherit', padding: '4px 0' }} />
        ) : (
          <button className="mono muted" style={{ background: 'none', border: 'none', letterSpacing: 1, minHeight: 44, padding: '8px 0' }}
            onClick={() => setNoteOpen(true)}>+ add a word</button>
        )}
      </div>
      <Action variant="primary" onClick={() => onSave(selected, note.trim() ? note.trim() : undefined)}>
        Save
      </Action>
    </div>
  )
}
