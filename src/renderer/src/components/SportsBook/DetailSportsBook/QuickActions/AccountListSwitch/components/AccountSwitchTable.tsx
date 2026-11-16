import { ColumnResizeMode, flexRender, Table } from '@tanstack/react-table'

import { AccountSwitchContextMenu } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/components/AccountSwitchContextMenu'
import {
  cellKey,
  CellPosition
} from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/utils'

import { AccountSwitchType } from '@shared/common/types'

const SELECT_COLUMN_IDS = ['loginURL', 'proxyScope']

interface AccountSwitchTableProps {
  table: Table<AccountSwitchType>
  columnResizeMode: ColumnResizeMode
  selection: Set<string>
  editingCell: CellPosition | null
  editingValue: string
  onEditingValueChange: (value: string) => void
  onStartEditing: (rowIndex: number, columnId: string) => void
  onSaveEditing: () => void
  onCancelEditing: () => void
  onCellMouseDown: (rowIndex: number, columnId: string, event: React.MouseEvent) => void
  onCellMouseEnter: (rowIndex: number, columnId: string) => void
  onMouseUp: () => void
  contextMenu: { x: number; y: number; visible: boolean }
  onContextMenu: (event: React.MouseEvent) => void
  onCut: () => void
  onCopy: () => void
  onPaste: () => void
}

export function AccountSwitchTable({
  table,
  columnResizeMode,
  selection,
  editingCell,
  editingValue,
  onEditingValueChange,
  onStartEditing,
  onSaveEditing,
  onCancelEditing,
  onCellMouseDown,
  onCellMouseEnter,
  onMouseUp,
  contextMenu,
  onContextMenu,
  onCut,
  onCopy,
  onPaste
}: AccountSwitchTableProps) {
  return (
    <div
      className="h-full w-full border border-border-default overflow-hidden"
      onContextMenu={onContextMenu}
    >
      <div
        onMouseUp={onMouseUp}
        style={{ direction: table.options.columnResizeDirection }}
        className="h-full w-full overflow-auto custom-scrollbar"
      >
        <table style={{ width: table.getCenterTotalSize() }} className="border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    colSpan={header.colSpan}
                    style={{
                      width: header.getSize(),
                      maxWidth: header.getSize(),
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                    className="sticky top-[-1px] z-10 truncate border bg-white border-border-default text-start pl-1 text-sm"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                    <div
                      onDoubleClick={() => header.column.resetSize()}
                      onMouseDown={header.getResizeHandler()}
                      onTouchStart={header.getResizeHandler()}
                      className={`resizer ${table.options.columnResizeDirection} ${
                        header.column.getIsResizing() ? 'isResizing' : ''
                      }`}
                      style={{
                        transform:
                          columnResizeMode === 'onEnd' && header.column.getIsResizing()
                            ? `translateX(${
                                (table.options.columnResizeDirection === 'rtl' ? -1 : 1) *
                                (table.getState().columnSizingInfo.deltaOffset ?? 0)
                              }px)`
                            : ''
                      }}
                    />
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row, rowIndex) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => {
                  const key = cellKey(rowIndex, cell.column.id)
                  const isSelected = selection.has(key)
                  const isSelectColumn = SELECT_COLUMN_IDS.includes(cell.column.id)
                  const isEditing =
                    !isSelectColumn &&
                    editingCell?.rowIndex === rowIndex &&
                    editingCell?.columnId === cell.column.id

                  return (
                    <td
                      key={cell.id}
                      style={{
                        width: cell.column.getSize(),
                        maxWidth: cell.column.getSize()
                      }}
                      className={`border border-border-default p-0 h-3 truncate cursor-pointer text-xs ${
                        isSelected ? 'bg-blue-200 text-black' : ''
                      }`}
                      onMouseDown={(e) => onCellMouseDown(rowIndex, cell.column.id, e)}
                      onMouseEnter={() => onCellMouseEnter(rowIndex, cell.column.id)}
                      onDoubleClick={() => onStartEditing(rowIndex, cell.column.id)}
                    >
                      <div className="relative">
                        {isEditing ? (
                          <input
                            autoFocus
                            value={editingValue}
                            onChange={(e) => onEditingValueChange(e.target.value)}
                            onPaste={(e) => {
                              const pastedValue = e.clipboardData.getData('text/plain')
                              onEditingValueChange(pastedValue)
                              e.preventDefault()
                            }}
                            onBlur={onSaveEditing}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') onSaveEditing()
                              if (e.key === 'Escape') onCancelEditing()
                            }}
                            className="w-full px-1 h-5 text-black text-xs"
                          />
                        ) : (
                          <div className={isSelectColumn ? '' : 'px-1'}>
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </div>
                        )}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AccountSwitchContextMenu
        x={contextMenu.x}
        y={contextMenu.y}
        visible={contextMenu.visible}
        onCut={onCut}
        onCopy={onCopy}
        onPaste={onPaste}
      />
    </div>
  )
}
