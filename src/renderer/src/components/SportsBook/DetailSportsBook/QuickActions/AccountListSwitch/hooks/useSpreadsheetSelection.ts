import { useEffect, useRef, useState } from 'react'
import { Table } from '@tanstack/react-table'

import {
  cellKey,
  CellPosition
} from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/utils'

import { AccountSwitchType } from '@shared/common/types'

const buildRange = (from: CellPosition, to: CellPosition, columnIds: string[]) => {
  const startRow = Math.min(from.rowIndex, to.rowIndex)
  const endRow = Math.max(from.rowIndex, to.rowIndex)
  const startCol = columnIds.indexOf(from.columnId)
  const endCol = columnIds.indexOf(to.columnId)

  const set = new Set<string>()
  for (let r = startRow; r <= endRow; r++) {
    for (let c = Math.min(startCol, endCol); c <= Math.max(startCol, endCol); c++) {
      set.add(cellKey(r, columnIds[c]))
    }
  }
  return set
}

export function useSpreadsheetSelection(table: Table<AccountSwitchType>) {
  const [selection, setSelection] = useState<Set<string>>(new Set())
  const [dragStart, setDragStart] = useState<CellPosition | null>(null)
  const [lastSelected, setLastSelected] = useState<CellPosition | null>(null)
  const isDraggingRef = useRef(false)

  const getColumnIds = () => table.getAllLeafColumns().map((col) => col.id)

  const selectSingleCell = (rowIndex: number, columnId: string) => {
    setSelection(new Set([cellKey(rowIndex, columnId)]))
    setLastSelected({ rowIndex, columnId })
  }

  const toggleCell = (rowIndex: number, columnId: string) => {
    const key = cellKey(rowIndex, columnId)
    setSelection((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
    setLastSelected({ rowIndex, columnId })
  }

  const selectCell = (rowIndex: number, columnId: string, event: React.MouseEvent) => {
    if (event.ctrlKey || event.metaKey) {
      toggleCell(rowIndex, columnId)
    } else if (event.shiftKey && lastSelected) {
      setSelection(buildRange(lastSelected, { rowIndex, columnId }, getColumnIds()))
    } else {
      selectSingleCell(rowIndex, columnId)
    }
  }

  const handleCellMouseDown = (rowIndex: number, columnId: string, event: React.MouseEvent) => {
    if (event.button !== 0 || columnId === 'actions') return
    selectCell(rowIndex, columnId, event)
    setDragStart({ rowIndex, columnId })
    isDraggingRef.current = true
  }

  const handleCellMouseEnter = (rowIndex: number, columnId: string) => {
    if (!isDraggingRef.current || !dragStart || columnId === 'actions') return
    setSelection(buildRange(dragStart, { rowIndex, columnId }, getColumnIds()))
  }

  const handleMouseUp = () => {
    isDraggingRef.current = false
    setDragStart(null)
  }

  const selectAll = () => {
    const columnIds = getColumnIds()
    const allKeys = new Set<string>()
    table.getRowModel().rows.forEach((_, rowIndex) => {
      columnIds.forEach((colId) => allKeys.add(cellKey(rowIndex, colId)))
    })
    setSelection(allKeys)
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!((e.ctrlKey || e.metaKey) && e.key === 'a')) return
      e.preventDefault()
      selectAll()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [table])

  return {
    selection,
    setSelection,
    handleCellMouseDown,
    handleCellMouseEnter,
    handleMouseUp,
    selectSingleCell
  }
}
