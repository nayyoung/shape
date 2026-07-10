import { afterEach, beforeEach, expect, test } from 'vitest'
import Dexie from 'dexie'
import { db } from './db'

// Simulate a database written by the v1 schema (blocks with no subActions),
// then let the current schema upgrade it (CR-01: default to []).
beforeEach(async () => { await db.delete() })
afterEach(async () => { if (db.isOpen()) db.close() })

test('v3 migration defaults existing blocks to an empty sub-action list', async () => {
  const legacy = new Dexie('shape')
  legacy.version(1).stores({
    templates: 'id, name, archived',
    dayLogs: 'dayKey, committed',
    appState: 'id',
  })
  await legacy.open()
  await legacy.table('templates').put({
    id: 't', name: 'Legacy', archived: false,
    blocks: [{ id: 'b1', label: 'Morning wash' }, { id: 'b2', label: 'Admin' }],
  })
  legacy.close()

  // Opening the app's schema (v3) runs the upgrade chain.
  await db.open()
  const t = await db.templates.get('t')
  expect(t!.blocks.map((b) => b.subActions)).toEqual([[], []])
})
