import type { Block, Template } from '../types'

let counter = 0
const defaultMakeId = () => `blk-${counter++}-${performance.now().toString(36)}`

export function TemplateEditor(
  { template, onChange, makeId = defaultMakeId }:
  { template: Template; onChange: (t: Template) => void; makeId?: () => string },
) {
  const setBlocks = (blocks: Block[]) => onChange({ ...template, blocks })

  const renameBlock = (id: string, label: string) =>
    setBlocks(template.blocks.map((b) => (b.id === id ? { ...b, label } : b)))
  const addBlock = () => setBlocks([...template.blocks, { id: makeId(), label: '' }])
  const removeBlock = (id: string) => setBlocks(template.blocks.filter((b) => b.id !== id))
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= template.blocks.length) return
    const next = [...template.blocks]
    ;[next[i], next[j]] = [next[j], next[i]]
    setBlocks(next)
  }

  return (
    <div>
      <input
        aria-label="template name" value={template.name}
        onChange={(e) => onChange({ ...template, name: e.target.value })}
      />
      <ol>
        {template.blocks.map((b, i) => (
          <li key={b.id}>
            <input
              aria-label={`label ${b.id}`} value={b.label}
              onChange={(e) => renameBlock(b.id, e.target.value)}
            />
            <button aria-label={`move ${b.label} up`} onClick={() => move(i, -1)}>↑</button>
            <button aria-label={`move ${b.label} down`} onClick={() => move(i, 1)}>↓</button>
            <button aria-label={`remove ${b.label}`} onClick={() => removeBlock(b.id)}>✕</button>
          </li>
        ))}
      </ol>
      <button onClick={addBlock}>add block</button>
    </div>
  )
}
