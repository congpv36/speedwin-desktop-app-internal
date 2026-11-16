import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AlertDialog, AlertDialogContent } from '@renderer/components/ui/alert-dialog'
import { Button } from '@renderer/components/ui/button'
import { Checkbox } from '@renderer/components/ui/checkbox'
import { DropdownMenuItem } from '@renderer/components/ui/dropdown-menu'
import CheckCircle from '@renderer/icons/check-circle'

import { SportsBookType } from '@shared/common/types'

function VIPAccountCheckerSetting({ sportsBook }: { sportsBook: SportsBookType }) {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  const [openModalSetting, setOpenModalSetting] = useState(false)
  const [isAutoLogoutEnabled, setIsAutoLogoutEnabled] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      const data = await window.electron.ipcRenderer.invoke(
        'VIPAccountCheckerSetting',
        sportsBook.platform
      )
      setIsAutoLogoutEnabled(Boolean(data))
    }
    fetchData()
  }, [openModalSetting])

  const save = () => {
    window.electron.ipcRenderer.send('updateVIPAccountCheckerSetting', {
      platform: sportsBook.platform,
      VIPAccountLogout: +isAutoLogoutEnabled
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
        className="focus:font-semibold cursor-pointer focus:bg-hover-default px-[16px] py-[4px] rounded-[4px]"
        onClick={() => setOpenModalSetting(true)}
      >
        {t('vip_account_checker_setting')}
      </DropdownMenuItem>

      <AlertDialog open={openModalSetting}>
        <AlertDialogContent className="p-0 rounded-[12px] h-[200px] w-[480px] flex flex-col gap-0">
          <header className="flex p-[24px]">
            <CheckCircle />
            <div className="ml-[6px] flex flex-col">
              <div className="flex justify-between">
                <p className="text-lg font-bold">{t('vip_account_checker_setting')}</p>
                <button
                  className="absolute top-[6px] right-[6px] font-normal block w-9 h-9 leading-none  hover:bg-gray-200 hover:rounded-full"
                  onClick={() => setOpenModalSetting(false)}
                >
                  ✕
                </button>
              </div>
              <p className="text-sm">{t('note_vip_account_checker_setting')}</p>
            </div>
          </header>

          <main className="flex-1 flex flex-col ">
            <div className="flex items-center justify-center">
              <Checkbox
                id="bordered-checkbox-1"
                className="mr-2"
                checked={isAutoLogoutEnabled}
                onCheckedChange={() => setIsAutoLogoutEnabled(!isAutoLogoutEnabled)}
              />

              <label htmlFor="bordered-checkbox-1" className=" font-medium cursor-pointer">
                {t('auto_logout_vip_account')}
              </label>
            </div>
          </main>

          <footer className="flex justify-end gap-2 border-t border-border-default p-[8px]">
            <Button
              onClick={() => setOpenModalSetting(false)}
              className="w-32 bg-transparent border border-border-default hover:bg-transparent hover:border-gray-400 !text-text-default"
            >
              {tCommon('cancel')}
            </Button>

            <Button onClick={save} className="w-32">
              {tCommon('save')}
            </Button>
          </footer>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default VIPAccountCheckerSetting
