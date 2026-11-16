import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import { AlertDialog, AlertDialogContent } from '@renderer/components/ui/alert-dialog'
import { Button } from '@renderer/components/ui/button'
import { DropdownMenuItem } from '@renderer/components/ui/dropdown-menu'
import SwitchHorizontalBorder from '@renderer/icons/switch-horizontal-border'

import { DataPlatformType } from '@shared/common/types'

function AccountSwitchingIsOnOff({ sportsBook }: { sportsBook: DataPlatformType }) {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  const { id: sportsBookId } = useParams()

  const [openModalSetting, setOpenModalSetting] = useState(false)
  const [settingOff, setSettingOff] = useState<'on' | 'off'>('off')

  useEffect(() => {
    const fetchListAccount = async () => {
      const data = await window.electron.ipcRenderer.invoke(
        'DataSwitchIntervalSetting',
        sportsBook.platform
      )
      if (data) {
        setSettingOff(data.switchAccountSetting)
      }
    }
    fetchListAccount()
  }, [openModalSetting])

  const confirm = () => {
    window.electron.ipcRenderer.send('DataUpdateSwitchSettingOFF', {
      sportsBookId,
      platform: sportsBook.platform,
      switchAccountSetting: settingOff === 'off' ? 'on' : 'off'
    })
    setOpenModalSetting(false)
  }

  return (
    <>
      <DropdownMenuItem
        onSelect={(e) => {
          e.preventDefault()
          setOpenModalSetting(true)
        }}
        className="focus:font-semibold  cursor-pointer focus:bg-hover-default px-[16px] py-[4px] rounded-[4px]"
        onClick={() => setOpenModalSetting(true)}
      >
        {t('account_switch_is')}{' '}
        <span
          className={
            settingOff === 'on'
              ? 'text-blue-500 pl-2 font-semibold'
              : 'text-red-500 font-semibold pl-2'
          }
        >
          {settingOff.toUpperCase()}
        </span>
      </DropdownMenuItem>

      <AlertDialog open={openModalSetting}>
        <AlertDialogContent className="p-0 rounded-[12px] h-[200px] w-[370px] flex flex-col justify-between gap-0">
          <header>
            <div className="flex flex-col justify-between items-center px-[24px] pt-[24px]">
              <SwitchHorizontalBorder />
              <div className="ml-[16px] mt-4 flex flex-col">
                <div className="flex justify-between">
                  <p className="text-lg font-semibold">
                    {t('turn_account_switching', {
                      status: settingOff === 'on' ? t('off') : t('on')
                    })}
                  </p>
                  <button
                    className="absolute top-[6px] right-[6px] font-normal block w-9 h-9 leading-none  hover:bg-gray-200 hover:rounded-full"
                    onClick={() => setOpenModalSetting(false)}
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          </header>

          <footer className="flex justify-end gap-2 border-t border-border-default p-[8px]">
            <Button
              onClick={() => setOpenModalSetting(false)}
              className="w-32 bg-transparent border border-border-default hover:bg-transparent hover:border-gray-400 !text-text-default"
            >
              {tCommon('cancel')}
            </Button>

            <Button onClick={confirm} className="w-32">
              {tCommon('confirm')}
            </Button>
          </footer>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default AccountSwitchingIsOnOff
