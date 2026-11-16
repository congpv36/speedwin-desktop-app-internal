import { Dispatch, SetStateAction, useEffect } from 'react'
import { Table } from '@tanstack/react-table'

import {
  cellKey,
  parseCellKey,
  sanitizeProxyScope
} from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/utils'

import { AccountSwitchType } from '@shared/common/types'

interface UseSpreadsheetClipboardParams {
  table: Table<AccountSwitchType>
  selection: Set<string>
  setSelection: Dispatch<SetStateAction<Set<string>>>
  data: AccountSwitchType[]
  setData: Dispatch<SetStateAction<AccountSwitchType[]>>
}

export function useSpreadsheetClipboard({
  table,
  selection,
  setSelection,
  data,
  setData
}: UseSpreadsheetClipboardParams) {
  const copySelectionToClipboard = () => {
    const rows = table.getRowModel().rows
    const colIds = table.getAllLeafColumns().map((col) => col.id)

    const text = rows
      .map((_, r) =>
        colIds
          .map((colId) =>
            selection.has(cellKey(r, colId))
              ? colId === 'id'
                ? String(r + 1)
                : String(rows[r].getValue(colId))
              : ''
          )
          .map((cell) => cell.trim())
          .join('\t')
          .trim()
      )
      .join('\n')
      .trim()

    navigator.clipboard.writeText(text).catch((err) => {
      console.error('Failed to copy to clipboard: ', err)
    })
  }

  const pasteClipboardText = (clipboardText: string | undefined) => {
    if (!clipboardText || selection.size === 0) return

    const rows = clipboardText
      .trim()
      .split(/\r?\n/)
      .map((row) => row.trim().split(/\s+/))
    if (rows.length === 0) return

    const selected = Array.from(selection).map(parseCellKey)
    const columnIds = table.getAllLeafColumns().map((col) => col.id)
    const minRow = Math.min(...selected.map((s) => s.rowIndex))
    const minColIndex = Math.min(...selected.map((s) => columnIds.indexOf(s.columnId)))

    setData((prev) => {
      const updated = [...prev]

      for (let r = 0; r < rows.length; r++) {
        const dataRow = rows[r]
        for (let c = 0; c < dataRow.length; c++) {
          const targetRow = minRow + r
          const targetColId = columnIds[minColIndex + c]

          if (targetRow < updated.length && targetColId && targetColId !== 'id') {
            let value = dataRow[c]?.trim()
            if (targetColId === 'proxyScope') {
              value = sanitizeProxyScope(value)
            }
            updated[targetRow] = { ...updated[targetRow], [targetColId]: value }
          }
        }
      }
      return updated
    })

    const newSelection = new Set<string>()
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[0].length; c++) {
        const targetRow = minRow + r
        const targetColId = columnIds[minColIndex + c]
        if (targetColId && targetColId !== 'id') {
          newSelection.add(cellKey(targetRow, targetColId))
        }
      }
    }
    setSelection(newSelection)
  }

  const cutSelectionToClipboard = () => {
    if (selection.size === 0) return

    const rows = table.getRowModel().rows
    const colIds = table.getAllLeafColumns().map((col) => col.id)

    const selectedByRow: Record<number, Record<string, boolean>> = {}
    let isIdSelected = false

    for (const key of selection) {
      const { rowIndex, columnId } = parseCellKey(key)
      selectedByRow[rowIndex] = selectedByRow[rowIndex] || {}
      selectedByRow[rowIndex][columnId] = true
      if (columnId === 'id') isIdSelected = true
    }

    const clipboardLines: string[] = []
    const newData = [...data]

    for (const rowIndexStr in selectedByRow) {
      const rowIndex = Number(rowIndexStr)
      const selectedCols = selectedByRow[rowIndex]
      const row = rows[rowIndex]
      const line: string[] = []

      for (const colId of colIds) {
        if (colId === 'id') {
          line.push(isIdSelected && selectedCols[colId] ? String(rowIndex + 1).trim() : '')
        } else if (selectedCols[colId]) {
          const val = row.getValue(colId) ?? ''
          line.push(String(val).trim())
          newData[rowIndex] = { ...newData[rowIndex], [colId]: '' }
        } else {
          line.push('')
        }
      }
      clipboardLines.push(line.join('\t').trim())
    }

    navigator.clipboard.writeText(clipboardLines.join('\n'))
    setData(newData)
  }

  useEffect(() => {
    const handleCopyEvent = (e: ClipboardEvent) => {
      e.preventDefault()
      copySelectionToClipboard()
    }

    const handlePasteEvent = (e: ClipboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return
      const clipboardText = e.clipboardData?.getData('text/plain')
      if (!clipboardText || selection.size === 0) return
      e.preventDefault()
      pasteClipboardText(clipboardText)
    }

    const handleCutKeyDown = (e: KeyboardEvent) => {
      if (!((e.ctrlKey || e.metaKey) && e.key === 'x') || selection.size === 0) return
      e.preventDefault()
      cutSelectionToClipboard()
    }

    window.addEventListener('copy', handleCopyEvent)
    window.addEventListener('paste', handlePasteEvent)
    window.addEventListener('keydown', handleCutKeyDown)
    return () => {
      window.removeEventListener('copy', handleCopyEvent)
      window.removeEventListener('paste', handlePasteEvent)
      window.removeEventListener('keydown', handleCutKeyDown)
    }
  }, [selection, table, data])

  return { copySelectionToClipboard, pasteClipboardText, cutSelectionToClipboard }
}
