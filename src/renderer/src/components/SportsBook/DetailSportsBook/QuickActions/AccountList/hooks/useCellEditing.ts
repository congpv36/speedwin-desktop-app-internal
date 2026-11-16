import { Dispatch, SetStateAction, useState } from 'react'

import { CellPosition } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList/utils'

import { AccountType } from '@shared/common/types'

interface UseCellEditingParams {
  data: AccountType[]
  setData: Dispatch<SetStateAction<AccountType[]>>
  onStartEditing?: () => void
}

export function useCellEditing({ data, setData, onStartEditing }: UseCellEditingParams) {
  const [editingCell, setEditingCell] = useState<CellPosition | null>(null)
  const [editingValue, setEditingValue] = useState('')

  const startEditing = (rowIndex: number, columnId: string) => {
    if (columnId === 'no' || columnId === 'actions') return
    setEditingCell({ rowIndex, columnId })
    setEditingValue(String(data[rowIndex][columnId as keyof AccountType] ?? ''))
    onStartEditing?.()
  }

  const saveEditing = () => {
    if (!editingCell) return
    const { rowIndex, columnId } = editingCell

    setData((prev) => {
      const updated = [...prev]
      updated[rowIndex] = { ...updated[rowIndex], [columnId]: editingValue }
      return updated
    })

    setEditingCell(null)
    setEditingValue('')
  }

  const cancelEditing = () => {
    setEditingCell(null)
    setEditingValue('')
  }

  return { editingCell, editingValue, setEditingValue, startEditing, saveEditing, cancelEditing }
}
