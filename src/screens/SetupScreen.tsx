import { useState } from 'react'
import type { Template } from '../types'
import { Frame } from '../components/ui/Frame'
import { Action } from '../components/ui/Action'
import { TemplatePicker } from '../components/TemplatePicker'
import { TemplateEditor } from '../components/TemplateEditor'

export function SetupScreen(
  { templates, onCommit, onSaveTemplate }:
  { templates: Template[]; onCommit: (t: Template) => void; onSaveTemplate: (t: Template) => void },
) {
  const [editing, setEditing] = useState<Template | null>(null)

  if (editing) {
    return (
      <Frame marker="EDIT">
        <TemplateEditor template={editing} onChange={setEditing} />
        <Action variant="primary" onClick={() => { onSaveTemplate(editing); setEditing(null) }}>done</Action>
      </Frame>
    )
  }

  return (
    <Frame marker="SETUP">
      <TemplatePicker templates={templates} onCommit={onCommit} onEdit={(t) => setEditing(t)} />
    </Frame>
  )
}
