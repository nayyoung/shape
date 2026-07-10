import type { Template } from '../types'

export function TemplatePicker(
  { templates, onCommit, onEdit }:
  { templates: Template[]; onCommit: (t: Template) => void; onEdit?: (t: Template) => void },
) {
  return (
    <div style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory' }}>
      {templates.map((t) => (
        <section
          key={t.id}
          style={{ flex: '0 0 100%', scrollSnapAlign: 'center', padding: '1rem' }}
        >
          <h2>{t.name}</h2>
          <ol>
            {t.blocks.map((b, i) => (
              <li key={b.id}>{i + 1}. {b.label}</li>
            ))}
          </ol>
          <button className="commit" onClick={() => onCommit(t)}>use this shape today</button>
          {onEdit && (
            <button aria-label={`edit ${t.name}`} onClick={() => onEdit(t)}>edit</button>
          )}
        </section>
      ))}
    </div>
  )
}
