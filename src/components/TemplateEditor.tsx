import type { Block, SubAction, Template } from '../types'

export const MAX_BLOCKS = 5

let counter = 0
const defaultMakeId = () => `blk-${counter++}-${performance.now().toString(36)}`

const reorder = <T,>(arr: T[], i: number, dir: -1 | 1): T[] | null => {
  const j = i + dir
  if (j < 0 || j >= arr.length) return null
  const next = [...arr]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

export function TemplateEditor(
  { template, onChange, makeId = defaultMakeId }:
  { template: Template; onChange: (t: Template) => void; makeId?: () => string },
) {
  const setBlocks = (blocks: Block[]) => onChange({ ...template, blocks })
  const atCap = template.blocks.length >= MAX_BLOCKS

  const renameBlock = (id: string, label: string) =>
    setBlocks(template.blocks.map((b) => (b.id === id ? { ...b, label } : b)))
  const addBlock = () => {
    if (atCap) return
    setBlocks([...template.blocks, { id: makeId(), label: '', subActions: [] }])
  }
  const removeBlock = (id: string) => setBlocks(template.blocks.filter((b) => b.id !== id))
  const moveBlock = (i: number, dir: -1 | 1) => {
    const next = reorder(template.blocks, i, dir)
    if (next) setBlocks(next)
  }

  const setSubActions = (blockId: string, subActions: SubAction[]) =>
    setBlocks(template.blocks.map((b) => (b.id === blockId ? { ...b, subActions } : b)))
  const subs = (b: Block): SubAction[] => b.subActions ?? []
  const addSub = (b: Block) =>
    setSubActions(b.id, [...subs(b), { id: makeId(), label: '' }])
  const renameSub = (b: Block, id: string, label: string) =>
    setSubActions(b.id, subs(b).map((s) => (s.id === id ? { ...s, label } : s)))
  const removeSub = (b: Block, id: string) =>
    setSubActions(b.id, subs(b).filter((s) => s.id !== id))
  const moveSub = (b: Block, i: number, dir: -1 | 1) => {
    const next = reorder(subs(b), i, dir)
    if (next) setSubActions(b.id, next)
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
            <button aria-label={`move ${b.label} up`} onClick={() => moveBlock(i, -1)}>▴</button>
            <button aria-label={`move ${b.label} down`} onClick={() => moveBlock(i, 1)}>▾</button>
            <button aria-label={`remove ${b.label}`} onClick={() => removeBlock(b.id)}>✕</button>
            <ul aria-label={`steps for ${b.label}`}>
              {subs(b).map((s, si) => (
                <li key={s.id}>
                  <input
                    aria-label={`step ${s.id}`} value={s.label}
                    onChange={(e) => renameSub(b, s.id, e.target.value)}
                  />
                  <button aria-label={`move step ${si + 1} of ${b.label} up`}
                    onClick={() => moveSub(b, si, -1)}>▴</button>
                  <button aria-label={`move step ${si + 1} of ${b.label} down`}
                    onClick={() => moveSub(b, si, 1)}>▾</button>
                  <button aria-label={`remove step ${si + 1} of ${b.label}`}
                    onClick={() => removeSub(b, s.id)}>✕</button>
                </li>
              ))}
            </ul>
            <button onClick={() => addSub(b)}>add step</button>
          </li>
        ))}
      </ol>
      {atCap ? (
        <p className="hint">Five blocks is the most a day holds. Fold detail into steps instead.</p>
      ) : (
        <button onClick={addBlock}>add block</button>
      )}
    </div>
  )
}
