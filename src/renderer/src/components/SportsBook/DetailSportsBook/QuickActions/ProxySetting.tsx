import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AlertDialog, AlertDialogContent } from '@renderer/components/ui/alert-dialog'
import { Button } from '@renderer/components/ui/button'
import { DropdownMenuItem } from '@renderer/components/ui/dropdown-menu'
import CheckCircle from '@renderer/icons/check-circle'

import { SportsBookType } from '@shared/common/types'

function ProxySetting({ sportsBook }: { sportsBook: SportsBookType }) {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  const [formData, setFormData] = useState({
    ipAddress: '',
    port: '',
    username: '',
    password: ''
  })

  const [openModalSetting, setOpenModalSetting] = useState(false)

  const closeModal = () => {
    setOpenModalSetting(false)
    setFormData({
      ipAddress: '',
      port: '0',
      username: '',
      password: ''
    })
  }
  const save = () => {
    window.electron.ipcRenderer.send('Data_ProxyServerSetting_Platform', {
      platformName: sportsBook.platform,
      formData
    })
    closeModal()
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
        {t('quick_proxy_setting')}
      </DropdownMenuItem>

      <AlertDialog open={openModalSetting}>
        <AlertDialogContent className="p-0 rounded-[12px] h-[420px] w-[430px] flex flex-col gap-0">
          <header>
            <div className="flex p-[16px]">
              <div>
                <CheckCircle />
              </div>
              <div className="ml-[16px] flex flex-col">
                <div className="flex justify-between">
                  <p className="text-lg font-bold">{t('quick_proxy_setting')}</p>
                  <button
                    className="absolute top-[6px] right-[6px] font-normal block w-9 h-9 leading-none  hover:bg-gray-200 hover:rounded-full"
                    onClick={closeModal}
                  >
                    ✕
                  </button>
                </div>
                <p className="text-sm ">{t('note_quick_proxy_setting')}</p>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-scroll px-[24px] pt-[24px] flex flex-col gap-[16px]">
            <div className="flex">
              <label className="font-medium w-[120px]">{t('ip_address')}</label>
              <input
                className="flex-1 h-[40px] bg-transparent border border-border-default rounded-lg py-[10px] px-[14px] focus:border-gray-500"
                type="text"
                value={formData.ipAddress}
                onChange={(e) => setFormData((prev) => ({ ...prev, ipAddress: e.target.value }))}
              />
            </div>
            <div className="flex">
              <label className="font-medium w-[120px]">{t('port')}</label>
              <input
                className="flex-1 h-[40px] bg-transparent border border-border-default rounded-lg py-[10px] px-[14px] focus:border-gray-500"
                type="text"
                value={formData.port}
                onChange={(e) => setFormData((prev) => ({ ...prev, port: e.target.value }))}
              />
            </div>
            <div className="flex">
              <label className="font-medium w-[120px]">{t('username_proxy')}</label>
              <input
                className="flex-1 h-[40px] bg-transparent border border-border-default rounded-lg py-[10px] px-[14px] focus:border-gray-500"
                type="text"
                value={formData.username}
                onChange={(e) => setFormData((prev) => ({ ...prev, username: e.target.value }))}
              />
            </div>
            <div className="flex">
              <label className="font-medium w-[120px]">{t('password_proxy')}</label>
              <input
                className="flex-1 h-[40px] bg-transparent border border-border-default rounded-lg py-[10px] px-[14px] focus:border-gray-500"
                type="text"
                value={formData.password}
                onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
              />
            </div>
          </main>

          <footer className="flex justify-end gap-2 border-t border-border-default p-[8px]">
            <Button
              onClick={closeModal}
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

export default ProxySetting
