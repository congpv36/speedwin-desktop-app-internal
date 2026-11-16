import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { ColumnResizeMode, getCoreRowModel, RowData, useReactTable } from '@tanstack/react-table'

import ClearAccountsDialog from '@renderer/components/ClearAccountsDialog'
import { NotificationError } from '@renderer/components/NotificationPopup/NotificationError'
import { AccountSwitchTable } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/components/AccountSwitchTable'
import { createColumnsAccountListSwitch } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/defaultColumnsAccountListSwitch'
import { useAccountSwitchRows } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/hooks/useAccountSwitchRows'
import { useCellEditing } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/hooks/useCellEditing'
import { useSpreadsheetClipboard } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/hooks/useSpreadsheetClipboard'
import { useSpreadsheetSelection } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/hooks/useSpreadsheetSelection'
import { Button } from '@renderer/components/ui/button'
import InformationCircle from '@renderer/icons/information-circle'

import { AccountSwitchType, SportsBookType } from '@shared/common/types'

declare module '@tanstack/react-table' {
  interface TableMeta<TData extends RowData> {
    updateData: (rowIndex: number, columnId: string, value: unknown) => void
    setHasError: (hasError: boolean) => void
  }
}

interface MainProps {
  setOpenModalSetting: (open: boolean) => void
  sportsBook: SportsBookType
}

export const Main = ({ setOpenModalSetting, sportsBook }: MainProps) => {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  const { id: sportsBookId } = useParams()

  const {
    data,
    setData,
    showAlertMsg,
    setShowAlertMsg,
    duplicateLoginIDs,
    showAlertMsgAccount,
    setShowAlertMsgAccount,
    duplicateLoginAccountIDs,
    handleMoveUp,
    handleMoveDown,
    handleClear,
    handleAddAccounts,
    handleSaveAccountList
  } = useAccountSwitchRows(sportsBook)

  const columns = useMemo(
    () =>
      createColumnsAccountListSwitch({
        onMoveUp: handleMoveUp,
        onMoveDown: handleMoveDown,
        t
      }),
    [t]
  )

  const [columnResizeMode] = useState<ColumnResizeMode>('onChange')

  const table = useReactTable<AccountSwitchType>({
    data,
    columns,
    columnResizeMode,
    getCoreRowModel: getCoreRowModel(),
    meta: {
      updateData: (rowIndex, columnId, value) => {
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
    useCellEditing({ data, setData })

  const [contextMenu, setContextMenu] = useState({ x: 0, y: 0, visible: false })
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [accountCount, setAccountCount] = useState<number>(1)

  const hasAutoSelectedRef = useRef(false)
  useEffect(() => {
    if (hasAutoSelectedRef.current || data.length === 0) return
    hasAutoSelectedRef.current = true
    const firstColumnId = table.getAllLeafColumns()[0]?.id ?? 'id'
    selectSingleCell(0, firstColumnId)
  }, [data, table, selectSingleCell])

  const handleRightClick = (e: React.MouseEvent) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, visible: true })
  }

  const handleCloseMenu = () => {
    setContextMenu((prev) => ({ ...prev, visible: false }))
  }

  const openDialog = () => setIsDialogOpen(true)
  const closeDialog = () => setIsDialogOpen(false)

  const handleConfirmAddAccounts = () => {
    handleAddAccounts(accountCount)
    closeDialog()
  }

  const handleSave = () => {
    handleSaveAccountList(sportsBookId, () => setOpenModalSetting(false))
  }

  return (
    <div className="h-full py-[16px]" onClick={handleCloseMenu}>
      <div className="h-full flex flex-col">
        <div className="flex-1 overflow-hidden pt-2">
          <AccountSwitchTable
            table={table}
            columnResizeMode={columnResizeMode}
            selection={selection}
            editingCell={editingCell}
            editingValue={editingValue}
            onEditingValueChange={setEditingValue}
            onStartEditing={startEditing}
            onSaveEditing={saveEditing}
            onCancelEditing={cancelEditing}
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

        <div className="flex mt-1.5 items-center justify-between">
          <div className="flex gap-2">
            <Button
              className="outline-none !text-text-default hover:border-gray-400 border bg-white hover:bg-inherit border-border-default py-0 px-8 leading-none  h-[40px] font-semibold w-[80px]"
              onClick={() => setOpenModalSetting(false)}
            >
              {tCommon('cancel')}
            </Button>

            <ClearAccountsDialog onClear={handleClear} />

            <Button
              className="outline-none !text-text-default hover:border-gray-400 border bg-white hover:bg-inherit border-border-default py-0 px-8 leading-none h-[40px] font-semibold "
              onClick={openDialog}
            >
              {t('add_accounts')}
            </Button>
          </div>

          <Button
            className="bg-brand-color w-[80px] border-none h-[40px] font-semibold  hover:bg-opacity-90 rounded-[8px]"
            onClick={handleSave}
          >
            {tCommon('save')}
          </Button>
        </div>

        <NotificationError
          title="Message"
          messageError={`Duplicate Account Detected:\n ${duplicateLoginIDs}`}
          showAlertDialog={showAlertMsg}
          setShowAlertDialog={setShowAlertMsg}
          ReactElement={<InformationCircle className="text-blue-500  mr-1" />}
        />
        <NotificationError
          title="Message"
          messageError={`Duplicate Account List: ${duplicateLoginAccountIDs.map((acc) => acc.loginID).join(', ')}`}
          showAlertDialog={showAlertMsgAccount}
          setShowAlertDialog={setShowAlertMsgAccount}
          ReactElement={<InformationCircle className="text-blue-500  mr-1" />}
        />

        <Dialog.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <Dialog.Portal>
            <Dialog.Content
              style={{ zIndex: 9999 }}
              className="fixed top-1/2 left-1/2 w-[300px] p-4 px-6 shadow-lg bg-white border border-border-default rounded-md transform -translate-x-1/2 -translate-y-1/2"
            >
              <Dialog.Title className="text-lg font-medium mt-3">
                {t('number_of_accounts')}
              </Dialog.Title>
              <input
                type="number"
                min={1}
                value={accountCount}
                onChange={(e) => setAccountCount(Number(e.target.value))}
                className="mt-2 w-full px-2 py-1 border border-border-default rounded-md"
                placeholder="Enter number"
              />

              <div className="mt-4 flex justify-between">
                <Dialog.Close asChild>
                  <button className="w-[80px] mr-[16px] outline-none border border-border-default hover:border-gray-400   h-[38px] font-semibold rounded-[8px]">
                    {tCommon('cancel')}
                  </button>
                </Dialog.Close>
                <Dialog.Close asChild>
                  <button
                    onClick={handleConfirmAddAccounts}
                    className="bg-brand-color text-white w-[80px] border-none h-[38px] font-semibold  hover:bg-opacity-90 rounded-[8px]"
                  >
                    {tCommon('save')}
                  </button>
                </Dialog.Close>
              </div>

              <Dialog.Close asChild>
                <button
                  aria-label="Close"
                  className="absolute top-[6px] right-[6px] font-normal block w-9 h-9 leading-none hover:bg-gray-200 hover:rounded-full"
                >
                  ✕
                </button>
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </div>
  )
}
