import { useEffect, useState } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { TFunction } from 'i18next'

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@renderer/components/ui/select'

import { AccountType, PlatformUrlType } from '@shared/common/types'

export function createColumnsAccountList({
  onMoveUp,
  onMoveDown,
  onFinal,
  platform,
  t
}: {
  onMoveUp: (rowIndex: number) => void
  onMoveDown: (rowIndex: number) => void
  onFinal: (rowIndex: number) => void
  platform?: string
  t: TFunction
}): ColumnDef<AccountType>[] {
  return [
    {
      id: 'no',
      header: () => <span className="text-xs">No</span>,
      cell: ({ row }) => {
        return (
          <span className="outline-none rounded-none flex items-center justify-center leading-none">
            {row.index + 1}
          </span>
        )
      },
      size: 30
    },
    {
      id: 'loginID',
      accessorKey: 'loginID',
      header: () => <span className="text-xs">{t('login_id')}</span>,
      footer: (props) => props.column.id,
      size: 120
    },
    {
      id: 'password',
      accessorKey: 'password',
      header: () => <span className="text-xs">{t('password')}</span>,
      footer: (props) => props.column.id,
      size: 120
    },
    ...(platform === 'Ps3838'
      ? [
          {
            id: 'secret',
            accessorKey: 'secret',
            header: () => <span className="text-xs">{t('secret_col')}</span>,
            footer: (props) => props.column.id,
            size: 135
          } as ColumnDef<AccountType>
        ]
      : []),
    {
      id: 'loginURL',
      accessorKey: 'loginURL',
      header: () => <span className="text-xs">{t('login_url')}</span>,
      footer: (props) => props.column.id,
      size: 200,
      cell: ({ getValue, row, column, table }) => {
        const [urls, setUrls] = useState<PlatformUrlType[]>([])
        const [isSelectOpen, setIsSelectOpen] = useState(false)

        const platformName = row.original.platformName

        useEffect(() => {
          if (!platformName) return

          const getUrl = async () => {
            const urls = await window.electron.ipcRenderer.invoke('GetUrl', platformName)
            setUrls(urls)
          }

          getUrl()
        }, [platformName])

        const handleChange = (value: string) => {
          table.options.meta?.updateData(row.index, column.id, value)
        }

        return (
          <div
            className={`flex px-0 py-0 w-full border border-none ${isSelectOpen ? ' border-border-default bg-blue-200 text-black' : 'border-layout-color'}`}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <Select
              onValueChange={handleChange}
              onOpenChange={(open) => setIsSelectOpen(open)}
              value={getValue() as string}
            >
              <SelectTrigger className="px-0 border-none py-0 h-[20px] focus:border-none  focus:ring-transparent text-xs">
                <SelectValue placeholder={String(getValue())} />
              </SelectTrigger>

              <SelectContent className="border rounded-none border-border-default bg-blue-200">
                <SelectGroup className="bg-white ">
                  {urls.map((url) => (
                    <SelectItem key={url.id} value={url.url} className="py-[1px] text-[12px]">
                      {url.url}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        )
      }
    },
    {
      id: 'customIP',
      accessorKey: 'customIP',
      header: () => <span className="text-xs">{t('custom_ip')}</span>,
      footer: (props) => props.column.id,
      size: 110
    },
    {
      id: 'proxyIP',
      accessorKey: 'proxyIP',
      header: () => <span className="text-xs">{t('proxy_ip')}</span>,
      footer: (props) => props.column.id,
      size: 110
    },
    {
      id: 'proxyPort',
      accessorKey: 'proxyPort',
      header: () => <span className="text-xs">{t('proxy_port')}</span>,
      footer: (props) => props.column.id,
      size: 74
    },
    {
      id: 'proxyUsername',
      accessorKey: 'proxyUsername',
      header: () => <span className="text-xs">{t('proxy_username')}</span>,
      footer: (props) => props.column.id,
      size: 120
    },
    {
      id: 'proxyPassword',
      accessorKey: 'proxyPassword',
      header: () => <span className="text-xs">{t('proxy_password')}</span>,
      footer: (props) => props.column.id,
      size: 100
    },
    {
      id: 'proxyScope',
      accessorKey: 'proxyScope',
      header: () => <span className="text-xs">{t('proxy_scope')}</span>,
      footer: (props) => props.column.id,
      size: 100,
      cell: ({ getValue, row, column, table }) => {
        const [isSelectOpen, setIsSelectOpen] = useState(false)
        const handleChange = (value: string) => {
          table.options.meta?.updateData(row.index, column.id, value)
        }

        return (
          <div
            className={`flex px-2 py-0 w-full border border-none ${isSelectOpen ? ' border-border-default bg-blue-200 text-black' : 'border-layout-color'}`}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <Select
              onValueChange={handleChange}
              onOpenChange={(open) => setIsSelectOpen(open)}
              defaultValue={'None'}
              value={getValue() as string}
            >
              <SelectTrigger className="w-24 border-none py-0 h-[20px] focus:border-none  focus:ring-transparent text-xs">
                <SelectValue placeholder="None" className="p-0 text-[12px]" />
              </SelectTrigger>
              <SelectContent className="w-[100px] ml-[-8px]  border rounded-none border-border-default bg-blue-200">
                <SelectItem
                  value="None"
                  className="focus:bg-blue-500 focus:text-white p-[1px] m-0 w-full h-[18px] text-xs"
                >
                  None
                </SelectItem>
                <SelectItem
                  value="OnlyLogin"
                  className="focus:bg-blue-500 focus:text-white  p-[1px] m-0 w-full h-[18px] text-xs"
                >
                  OnlyLogin
                </SelectItem>
                <SelectItem
                  value="Full"
                  className="focus:bg-blue-500 focus:text-white  p-[1px] m-0 w-full h-[18px] text-xs"
                >
                  Full
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        )
      }
    },
    {
      id: 'actions',
      header: () => <span className="text-xs">{t('actions')}</span>,
      size: 171,
      cell: ({ row }) => (
        <div className="flex gap-1">
          <button
            onClick={() => onMoveUp(row.index)}
            className="border border-gray-500  px-1 rounded-[3px] h-[18px] hover:bg-blue-200 hover:text-black text-xs"
          >
            ⬆ Up
          </button>
          <button
            onClick={() => onMoveDown(row.index)}
            className="border border-gray-500 px-1 rounded-[3px] h-[18px]  hover:bg-blue-200 hover:text-black text-xs"
          >
            ⬇ Down
          </button>

          <button
            onClick={() => onFinal(row.index)}
            className="border border-gray-500 px-1 rounded-[3px] h-[18px]  hover:bg-blue-200 hover:text-black text-xs"
          >
            ⬇ Final
          </button>
        </div>
      )
    }
  ]
}
