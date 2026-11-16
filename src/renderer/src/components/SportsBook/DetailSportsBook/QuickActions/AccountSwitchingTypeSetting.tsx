import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import { AlertDialog, AlertDialogContent } from '@renderer/components/ui/alert-dialog'
import { Button } from '@renderer/components/ui/button'
import { DropdownMenuItem } from '@renderer/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@renderer/components/ui/select'
import SwitchHorizontalBorder from '@renderer/icons/switch-horizontal-border'

import { DataPlatformType } from '@shared/common/types'

function AccountSwitchingTypeSetting({ sportsBook }: { sportsBook: DataPlatformType }) {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  const { id: sportsBookId } = useParams()
  const [openModalSetting, setOpenModalSetting] = useState(false)

  const [accountType, setAccountType] = useState<string>('All')
  const [isSelectOpen, setIsSelectOpen] = useState(false)

  useEffect(() => {
    const fetchListAccount = async () => {
      const data = await window.electron.ipcRenderer.invoke(
        'DataSwitchIntervalSetting',
        sportsBook.platform
      )
      if (data) {
        setAccountType(data.accountType)
      }
    }
    fetchListAccount()
  }, [openModalSetting])

  const handleChange = (value: string) => {
    setAccountType(value)
  }

  const handleOk = () => {
    window.electron.ipcRenderer.send('DataUpdateSwitchTypeSetting', {
      sportsBookId,
      platform: sportsBook.platform,
      accountType: accountType
    })

    setOpenModalSetting(false)
  }

  const accountTypeOptions = [
    {
      value: 'All',
      label: t('all_account')
    },
    {
      value: 'Betting',
      label: t('betting_accounts_only')
    },
    {
      value: 'Refresh',
      label: t('refresh_accounts_only')
    }
  ]

  const selectedAccountType =
    accountTypeOptions.find((item) => item.value === accountType)?.label || t('all_account')

  return (
    <>
      <DropdownMenuItem
        onSelect={(e) => {
          e.preventDefault()
          setOpenModalSetting(true)
        }}
        className="focus:font-semibold cursor-pointer focus:bg-hover-default px-[16px] py-[4px] rounded-[4px]"
        onClick={() => setOpenModalSetting(true)}
      >
        {t('account_switching_type')}
      </DropdownMenuItem>

      <AlertDialog open={openModalSetting}>
        <AlertDialogContent className="p-0 rounded-[12px] h-[246px] w-[380px] flex flex-col justify-between gap-0">
          <header>
            <div className="flex px-[24px] py-[20px]">
              <div>
                <SwitchHorizontalBorder />
              </div>
              <div className="ml-[16px] flex flex-col">
                <div className="flex justify-between">
                  <p className="text-lg font-bold">{t('account_switching_type')}</p>
                  <button
                    className="absolute top-[6px] right-[6px] font-normal block w-9 h-9 leading-none  hover:bg-gray-200 hover:rounded-full"
                    onClick={() => setOpenModalSetting(false)}
                  >
                    ✕
                  </button>
                </div>
                <p className="text-sm">{t('note_account_switching_type')}</p>
              </div>
            </div>
          </header>

          <main className="flex-1 px-[24px] flex gap-[12px]">
            <div className="flex-1">
              <div>{t('account_type')}</div>
              <Select
                onValueChange={handleChange}
                onOpenChange={(open) => setIsSelectOpen(open)}
                value={accountType as string}
              >
                <SelectTrigger className="h-[48px] focus:ring-0 border border-border-default p-0">
                  <SelectValue placeholder="None">{selectedAccountType}</SelectValue>
                </SelectTrigger>
                <SelectContent className="border-border-default">
                  {accountTypeOptions.map((item) => (
                    <SelectItem
                      key={item.value}
                      value={item.value}
                      className="border border-white focus:bg-blue-500 focus:text-white p-[1px] m-0 w-full"
                    >
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </main>

          <footer className="flex justify-end gap-2 border-t border-border-default p-[8px]">
            <Button
              onClick={() => setOpenModalSetting(false)}
              className="w-32 bg-transparent border border-border-default hover:bg-transparent hover:border-gray-400 !text-text-default"
            >
              {tCommon('cancel')}
            </Button>

            <Button onClick={handleOk} className="w-32">
              {tCommon('save')}
            </Button>
          </footer>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default AccountSwitchingTypeSetting
