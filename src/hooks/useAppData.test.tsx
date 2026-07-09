import { beforeEach, expect, test } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { db } from '../db/db'
import { useAppData } from './useAppData'

beforeEach(async () => { await db.delete(); await db.open() })

const fixedNow = () => new Date(2026, 6, 9, 9, 0)

test('loads seeded templates and starts in SETUP', async () => {
  const { result } = renderHook(() => useAppData(fixedNow))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.templates.map((t) => t.name)).toEqual(['Standard', 'Wash', 'Low Energy Day'])
  expect(result.current.dayState).toBe('SETUP')
})

test('commit moves to LIVE and logBlock records chips', async () => {
  const { result } = renderHook(() => useAppData(fixedNow))
  await waitFor(() => expect(result.current.loading).toBe(false))

  await act(async () => { await result.current.commit(result.current.templates[0]) })
  expect(result.current.dayState).toBe('LIVE')

  const blockId = result.current.todayLog!.blocks[1].blockId
  await act(async () => { await result.current.logBlock(blockId, ['flowed']) })
  expect(result.current.todayLog!.blocks[1].chips).toEqual(['flowed'])
})

test('with the default clock, the load effect settles (no render loop)', async () => {
  let renders = 0
  const { result } = renderHook(() => { renders++; return useAppData() })
  await waitFor(() => expect(result.current.loading).toBe(false))
  const settled = renders
  await new Promise((r) => setTimeout(r, 150))
  expect(renders).toBe(settled) // no further renders after settling
})
