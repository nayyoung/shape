import type { Template } from '../types'
import { Action } from './ui/Action'

export function TemplatePicker(
  { templates, onCommit, onEdit }:
  { templates: Template[]; onCommit: (t: Template) => void; onEdit?: (t: Template) => void },
) {
  return (
    <div style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory' }}>
      {templates.map((t, ti) => (
        <section key={t.id} style={{ flex: '0 0 100%', scrollSnapAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 className="upper" style={{ margin: 0, fontSize: 26, letterSpacing: '-0.5px' }}>{t.name}</h2>
            <span className="mono faint" style={{ fontSize: 11 }}>
              {String(ti + 1).padStart(2, '0')}/{String(templates.length).padStart(2, '0')}
            </span>
          </div>
          <div style={{ marginTop: 12, borderBottom: '2px solid var(--ink)' }}>
            {t.blocks.map((b, i) => (
              <div key={b.id} className="ruled-row">
                <span className="row-marker">{String(i + 1).padStart(2, '0')}</span>
                <span className="row-body">{b.label}</span>
              </div>
            ))}
          </div>
          <Action variant="primary" arrow onClick={() => onCommit(t)}>use this shape today</Action>
          {onEdit && (
            <Action variant="neutral" aria-label={`edit ${t.name}`} onClick={() => onEdit(t)}>edit</Action>
          )}
        </section>
      ))}
    </div>
  )
}
