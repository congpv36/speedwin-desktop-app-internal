import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { ColumnResizeMode, getCoreRowModel, useReactTable } from '@tanstack/react-table'

import { createColumnsAccountList } from '@renderer/components/AccountList/defaultColumnsAccountList'
import { AccountTable } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList/components/AccountTable'
import { useAccountListRows } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList/hooks/useAccountListRows'
import { useCellEditing } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList/hooks/useCellEditing'
import { useSpreadsheetClipboard } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList/hooks/useSpreadsheetClipboard'
import { useSpreadsheetSelection } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList/hooks/useSpreadsheetSelection'
import RandomIP from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList/RandomIP'
import { parseCellKey } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList/utils'
import { COUNTRY_IP } from '@renderer/lib/country-ip.data'

import { SportsBookType } from '@shared/common/types'

interface MainProps {
  setOpenModalSetting: (open: boolean) => void
  sportsBook: SportsBookType
}

export const Main = ({ setOpenModalSetting, sportsBook }: MainProps) => {
  const { t } = useTranslation('common')
  const { t: tColumns } = useTranslation('main')
  const { id: sportsBookId } = useParams()

  const {
    data,
    setData,
    loginIDErrors,
    setLoginIDErrors,
    handleMoveUp,
    handleMoveDown,
    handleMoveToFinal,
    handleSaveAccountList
  } = useAccountListRows(sportsBook)

  const columns = useMemo(
    () =>
      createColumnsAccountList({
        onMoveUp: handleMoveUp,
        onMoveDown: handleMoveDown,
        onFinal: handleMoveToFinal,
        platform: sportsBook.platform,
        t: tColumns
      }),
    [tColumns, sportsBook.platform]
  )

  const [columnResizeMode] = useState<ColumnResizeMode>('onChange')

  const table = useReactTable({
    data,
    columns,
    columnResizeMode,
    getCoreRowModel: getCoreRowModel(),
    meta: {
      updateData: (rowIndex: number, columnId: string, value: unknown) => {
        setData((old) =>
          old.map((row, index) => (index === rowIndex ? { ...row, [columnId]: value } : row))
        )
      },
      setHasError: () => {}
    }
  })

  const {
    selection,
    setSelection,
    handleCellMouseDown,
    handleCellMouseEnter,
    handleMouseUp,
    selectSingleCell
  } = useSpreadsheetSelection(table)

  const { copySelectionToClipboard, pasteClipboardText, cutSelectionToClipboard } =
    useSpreadsheetClipboard({ table, selection, setSelection, data, setData })

  const { editingCell, editingValue, setEditingValue, startEditing, saveEditing, cancelEditing } =
    useCellEditing({ data, setData, onStartEditing: () => setLoginIDErrors({}) })

  const [contextMenu, setContextMenu] = useState({ x: 0, y: 0, visible: false })

  const hasAutoSelectedRef = useRef(false)
  useEffect(() => {
    if (hasAutoSelectedRef.current || data.length === 0) return
    hasAutoSelectedRef.current = true
    const firstColumnId = table.getAllLeafColumns()[0]?.id ?? 'no'
    selectSingleCell(0, firstColumnId)
  }, [data, table, selectSingleCell])

  const handleRightClick = (e: React.MouseEvent) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, visible: true })
  }

  const handleCloseMenu = () => {
    setContextMenu((prev) => ({ ...prev, visible: false }))
  }

  const handleClear = () => {
    if (selection.size === 0) return

    const selectedByRow: Record<number, Record<string, boolean>> = {}
    for (const key of selection) {
      const { rowIndex, columnId } = parseCellKey(key)
      selectedByRow[rowIndex] = selectedByRow[rowIndex] || {}
      selectedByRow[rowIndex][columnId] = true
    }

    setData((prev) => {
      const updated = [...prev]
      for (const rowIndexStr in selectedByRow) {
        const rowIndex = Number(rowIndexStr)
        const selectedCols = selectedByRow[rowIndex]

        updated[rowIndex] = {
          ...updated[rowIndex],
          ...Object.fromEntries(
            Object.keys(selectedCols)
              .filter((colId) => colId !== 'no' && colId !== 'actions')
              .map((colId) => [colId, ''])
          )
        }
      }
      return updated
    })

    setSelection(new Set())
  }

  const handleSelectCountry = (country: string) => {
    const customIndexes = Array.from(selection)
      .filter((item) => item.includes('customIP'))
      .map((item) => Number(item.split('-')[0]))

    const listIP = COUNTRY_IP[country]
    const shuffledIPs = [...listIP].sort(() => Math.random() - 0.5)
    let ipPointer = 0

    setData((prev) =>
      prev.map((item, index) => {
        if (!customIndexes.includes(index)) return item

        const randomIP =
          shuffledIPs[ipPointer++] ?? listIP[Math.floor(Math.random() * listIP.length)]
        return { ...item, customIP: randomIP }
      })
    )
  }

  const handleSave = () => {
    handleSaveAccountList(sportsBookId, () => setOpenModalSetting(false))
  }

  return (
    <div className="h-full py-[16px]" onClick={handleCloseMenu}>
      <div className="h-full flex flex-col">
        <div className="flex-1 overflow-hidden pt-2">
          <AccountTable
            table={table}
            columnResizeMode={columnResizeMode}
            selection={selection}
            editingCell={editingCell}
            editingValue={editingValue}
            onEditingValueChange={setEditingValue}
            onStartEditing={startEditing}
            onSaveEditing={saveEditing}
            onCancelEditing={cancelEditing}
            loginIDErrors={loginIDErrors}
            onCellMouseDown={handleCellMouseDown}
            onCellMouseEnter={handleCellMouseEnter}
            onMouseUp={handleMouseUp}
            contextMenu={contextMenu}
            onContextMenu={handleRightClick}
            onCut={cutSelectionToClipboard}
            onCopy={copySelectionToClipboard}
            onPaste={async () => pasteClipboardText(await navigator.clipboard.readText())}
          />
        </div>
        <div className="flex gap-[16px] mt-[24px] justify-between">
          <div>
            <button
              className="w-[80px] outline-none border border-border-default hover:border-gray-400  h-[40px] font-semibold rounded-[8px] mr-3"
              onClick={handleClear}
            >
              {t('clear')}
            </button>
            <RandomIP onSelectCountry={handleSelectCountry} />
          </div>

          <div>
            <button
              className="w-[80px] mr-[16px] outline-none border border-border-default hover:border-gray-400  h-[40px] font-semibold rounded-[8px]"
              onClick={() => setOpenModalSetting(false)}
            >
              {t('cancel')}
            </button>
            <button
              className="bg-brand-color text-white w-[80px] border-none  h-[40px] font-semibold  hover:bg-opacity-90 rounded-[8px]"
              onClick={handleSave}
            >
              {t('save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
