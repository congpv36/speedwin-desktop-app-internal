import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import { AlertDialog, AlertDialogContent } from '@renderer/components/ui/alert-dialog'
import { Button } from '@renderer/components/ui/button'
import { DropdownMenuItem } from '@renderer/components/ui/dropdown-menu'
import ClockPlus from '@renderer/icons/clock-plus'

import { SportsBookType } from '@shared/common/types'

function DelayLoginSetting({ sportsBook }: { sportsBook: SportsBookType }) {
  const { t } = useTranslation('main')
  const { t: tcommon } = useTranslation('common')

  const { id: sportsBookId } = useParams()

  const [openModalSetting, setOpenModalSetting] = useState(false)

  const [delayLoginFrom, setDelayLoginFrom] = useState<string>('0')
  const [delayLoginTo, setDelayLoginTo] = useState<string>('0')

  useEffect(() => {
    const fetchListAccount = async () => {
      const data = await window.electron.ipcRenderer.invoke(
        'DataDelayedLoginSetting',
        sportsBook.platform
      )

      if (data) {
        setDelayLoginFrom(data.delayLoginSec_from)
        setDelayLoginTo(data.delayLoginSec_to)
      }
    }
    fetchListAccount()
  }, [openModalSetting])

  const handleDelayFromChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDelayLoginFrom(e.target.value)
  }

  const handleDelayToChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDelayLoginTo(e.target.value)
  }

  const save = () => {
    let newDelayLoginFrom = delayLoginFrom === '' ? 1 : parseInt(String(delayLoginFrom), 10)
    let newDelayLoginTo = delayLoginTo === '' ? 1 : parseInt(String(delayLoginTo), 10)

    if (newDelayLoginFrom <= 0) newDelayLoginFrom = 1
    if (newDelayLoginTo <= 0) newDelayLoginTo = 1

    if (newDelayLoginFrom > 9999) newDelayLoginFrom = 9999
    if (newDelayLoginTo > 9999) newDelayLoginTo = 9999

    if (newDelayLoginTo < newDelayLoginFrom) {
      newDelayLoginTo = newDelayLoginFrom
    }

    newDelayLoginFrom = Math.floor(newDelayLoginFrom)
    newDelayLoginTo = Math.floor(newDelayLoginTo)

    setDelayLoginFrom(newDelayLoginFrom + '')
    setDelayLoginTo(newDelayLoginTo + '')

    window.electron.ipcRenderer.send('DataUpdateDelayedLoginSetting', {
      sportsBookId,
      platform: sportsBook.platform,
      delayLoginSec_from: newDelayLoginFrom + '',
      delayLoginSec_to: newDelayLoginTo + ''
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
        {t('delayed_login_setting')}
      </DropdownMenuItem>

      <AlertDialog open={openModalSetting}>
        <AlertDialogContent className="p-0 rounded-[12px] h-[226px] w-[480px] flex flex-col gap-0">
          <header className="flex p-[24px]">
            <ClockPlus />
            <div className="ml-[6px] flex flex-col">
              <div className="flex justify-between">
                <p className="text-lg font-bold"> {t('delayed_login_setting')}</p>
                <button
                  className="absolute top-[6px] right-[6px] font-normal block w-9 h-9 leading-none hover:bg-hover-default hover:rounded-full"
                  onClick={() => setOpenModalSetting(false)}
                >
                  ✕
                </button>
              </div>
              <p className="text-sm">{t('note_delayed_login_setting')}</p>
            </div>
          </header>

          <main className="flex-1 flex gap-[16px] px-[8px]">
            <div className="flex-1">
              <p className="font-semibold text-sm ml-1">{t('delay_login_from')}</p>
              <input
                className="w-full h-[40px] bg-transparent border border-border-default rounded-lg py-[10px] px-[10px] focus:border-gray-500"
                type="number"
                id="quantity1"
                name="quantity1"
                min="1"
                max="9999"
                value={delayLoginFrom}
                onChange={handleDelayFromChange}
              />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm ml-1">{t('delay_login_to')}</p>
              <input
                className="w-full h-[40px] bg-transparent border border-border-default rounded-lg py-[10px] px-[10px] focus:border-gray-500"
                type="number"
                id="quantity2"
                name="quantity2"
                min="1"
                max="9999"
                value={delayLoginTo}
                onChange={handleDelayToChange}
              />
            </div>
          </main>

          <footer className="flex justify-end gap-2 border-t border-border-default p-[8px]">
            <Button
              onClick={() => setOpenModalSetting(false)}
              className="w-32 bg-transparent border border-border-default hover:bg-transparent hover:border-gray-400 !text-text-default"
            >
              {tcommon('cancel')}
            </Button>

            <Button onClick={save} className="w-32">
              {tcommon('save')}
            </Button>
          </footer>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default DelayLoginSetting
