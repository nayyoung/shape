import type { Block, Template } from '../types'
import { Action } from './ui/Action'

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

  const inputStyle: React.CSSProperties = {
    flex: 1, background: 'none', border: 'none',
    borderBottom: '1px solid var(--rule)', color: 'var(--ink)',
    font: 'inherit', textTransform: 'uppercase', letterSpacing: '0.5px', padding: '4px 0',
  }
  const glyph: React.CSSProperties = {
    background: 'none', border: '1px solid var(--rule)', color: 'var(--ink)',
    width: 32, height: 32, fontFamily: 'var(--mono)',
  }

  return (
    <div>
      <input
        aria-label="template name" value={template.name}
        onChange={(e) => onChange({ ...template, name: e.target.value })}
        style={{ ...inputStyle, fontSize: 22, fontWeight: 700, marginBottom: 8 }}
      />
      <div style={{ borderBottom: '2px solid var(--ink)' }}>
        {template.blocks.map((b, i) => (
          <div key={b.id} className="ruled-row">
            <span className="row-marker">{String(i + 1).padStart(2, '0')}</span>
            <input aria-label={`label ${b.id}`} value={b.label}
              onChange={(e) => renameBlock(b.id, e.target.value)} style={inputStyle} />
            <span className="row-right">
              <button style={glyph} aria-label={`move ${b.label} up`} onClick={() => move(i, -1)}>↑</button>
              <button style={glyph} aria-label={`move ${b.label} down`} onClick={() => move(i, 1)}>↓</button>
              <button style={glyph} aria-label={`remove ${b.label}`} onClick={() => removeBlock(b.id)}>✕</button>
            </span>
          </div>
        ))}
      </div>
      <Action variant="neutral" onClick={addBlock}>add block</Action>
    </div>
  )
}
