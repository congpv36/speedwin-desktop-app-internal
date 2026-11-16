import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import { AlertDialog, AlertDialogContent } from '@renderer/components/ui/alert-dialog'
import { Button } from '@renderer/components/ui/button'
import { DropdownMenuItem } from '@renderer/components/ui/dropdown-menu'
import SearchBorderLg from '@renderer/icons/search-border-lg'

import { SportsBookType } from '@shared/common/types'

function HighlightAccount({ sportsBook }: { sportsBook: SportsBookType }) {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  const { id: sportsBookId } = useParams()

  const [openModalSetting, setOpenModalSetting] = useState(false)
  const [formData, setFormData] = useState({
    hight_account: ''
  })

  useEffect(() => {
    const fetchListAccount = async () => {
      const data = await window.electron.ipcRenderer.invoke(
        'DataSwitchIntervalSetting',
        sportsBook.platform
      )

      if (data) {
        setFormData({ hight_account: data.hight_account })
      }
    }
    fetchListAccount()
  }, [])

  const closeModal = () => {
    setOpenModalSetting(false)
    setFormData({
      hight_account: ''
    })
  }

  const save = () => {
    window.electron.ipcRenderer.send('DataUpdateSwitchHighLight', {
      sportsBookId,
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
        {t('highlight_account')}
      </DropdownMenuItem>

      <AlertDialog open={openModalSetting}>
        <AlertDialogContent className="p-0 rounded-[12px] h-[260px] w-[380px] flex flex-col gap-0">
          <header>
            <div className="flex flex-col justify-between items-center px-[24px] pt-[24px]">
              <SearchBorderLg />
              <div className="ml-[16px] mt-4 flex flex-col">
                <div className="flex justify-between">
                  <p className="text-lg font-bold">{t('highlight_account')}</p>
                  <button
                    className="absolute top-[6px] right-[6px] font-normal block w-9 h-9 leading-none  hover:bg-gray-200 hover:rounded-full"
                    onClick={closeModal}
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          </header>

          <main className=" overflow-y-scroll px-[24px] pt-[24px] pb-[14px] flex flex-col gap-[16px]">
            <input
              placeholder={t('username')}
              className="flex-1 h-[44px] bg-transparent border border-border-default rounded-lg py-[10px] px-[14px] focus:border-gray-500"
              type="text"
              value={formData.hight_account}
              onChange={(e) => setFormData((prev) => ({ ...prev, hight_account: e.target.value }))}
            />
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

export default HighlightAccount
