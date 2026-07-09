import { useState } from 'react'
import type { Template } from '../types'
import { TemplatePicker } from '../components/TemplatePicker'
import { TemplateEditor } from '../components/TemplateEditor'

export function SetupScreen(
  { templates, onCommit, onSaveTemplate }:
  { templates: Template[]; onCommit: (t: Template) => void; onSaveTemplate: (t: Template) => void },
) {
  const [editing, setEditing] = useState<Template | null>(null)

  if (editing) {
    return (
      <main style={{ padding: '1.5rem' }}>
        <TemplateEditor template={editing} onChange={setEditing} />
        <button onClick={() => { onSaveTemplate(editing); setEditing(null) }}>done</button>
      </main>
    )
  }

  return (
    <main style={{ padding: '1.5rem' }}>
      <TemplatePicker templates={templates} onCommit={onCommit} onEdit={(t) => setEditing(t)} />
    </main>
  )
}
