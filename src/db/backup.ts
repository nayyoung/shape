import { db, type BackupRow } from './db'
import { exportData, importData, type Backup } from './transfer'

const KEEP = 3                       // rotating snapshots retained in Dexie
const OPFS_FILE = 'shape-backup-latest.json'

async function writeOpfs(backup: Backup): Promise<void> {
  // Origin Private File System — best effort. Absent in most PWAs today
  // (and in the test env), in which case the Dexie table is the source of truth.
  const storage = (navigator as unknown as { storage?: StorageManager }).storage
  if (!storage || typeof storage.getDirectory !== 'function') return
  const root = await storage.getDirectory()
  const handle = await root.getFileHandle(OPFS_FILE, { create: true })
  const writable = await handle.createWritable()
  await writable.write(JSON.stringify(backup))
  await writable.close()
}

/**
 * Silently snapshot all data at a period boundary (CR-07). Called on report
 * generation. Deduped per dayKey so repeated loads while a report is pending
 * don't pile up duplicate snapshots. Any failure is logged, never surfaced.
 */
export async function writeAutoBackup(dayKey: string, at: number): Promise<void> {
  try {
    const newest = await db.backups.orderBy('createdAt').last()
    if (newest?.dayKey === dayKey) return   // already snapshotted this period

    const data = await exportData()
    await db.backups.add({ createdAt: at, dayKey, data } as BackupRow)

    const ids = (await db.backups.orderBy('createdAt').reverse().toArray())
      .slice(KEEP)
      .map((r) => r.id!)
    if (ids.length) await db.backups.bulkDelete(ids)

    await writeOpfs(data)
  } catch (e) {
    console.error('auto-backup failed', e)
  }
}

export async function listAutoBackups(): Promise<BackupRow[]> {
  return db.backups.orderBy('createdAt').reverse().toArray()
}

export async function restoreAutoBackup(id: number): Promise<void> {
  const row = await db.backups.get(id)
  if (!row) throw new Error('backup not found')
  await importData(row.data)
}
