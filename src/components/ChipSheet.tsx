import { useState } from 'react'
import type { Chip, LoggedBlock } from '../types'
import { CHIPS } from '../domain/chips'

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
      <h2>{block.label}</h2>
      <div>
        {CHIPS.map((chip) => (
          <button key={chip} aria-pressed={selected.includes(chip)} onClick={() => toggle(chip)}>
            {chip}
          </button>
        ))}
      </div>
      {noteOpen ? (
        <input aria-label="note" value={note} onChange={(e) => setNote(e.target.value)} />
      ) : (
        <button onClick={() => setNoteOpen(true)}>+ add a word</button>
      )}
      <button onClick={() => onSave(selected, note.trim() ? note.trim() : undefined)}>
        Save
      </button>
    </div>
  )
}
