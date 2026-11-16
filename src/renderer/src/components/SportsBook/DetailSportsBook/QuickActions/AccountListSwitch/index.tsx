import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Main } from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/Main'
import { AlertDialog, AlertDialogContent } from '@renderer/components/ui/alert-dialog'
import { DropdownMenuItem } from '@renderer/components/ui/dropdown-menu'
import UsersICon from '@renderer/icons/users'

import { SportsBookType } from '@shared/common/types'

function AccountListSwitch({ sportsBook }: { sportsBook: SportsBookType }) {
  const { t } = useTranslation('main')

  const [openModalSetting, setOpenModalSetting] = useState(false)

  return (
    <>
      <DropdownMenuItem
        onSelect={(e) => {
          e.preventDefault()
          setOpenModalSetting(true)
        }}
        className="focus:font-semibold cursor-pointer  focus:bg-hover-default px-[16px] py-[4px] rounded-[4px]"
        onClick={() => setOpenModalSetting(true)}
      >
        {t('account_list_switch')}
      </DropdownMenuItem>

      <AlertDialog open={openModalSetting}>
        <AlertDialogContent className="p-0 px-[16px] rounded-[12px] h-5/6 w-11/12 min-w-[650px] border-none flex flex-col gap-0">
          <header className="flex pt-[16px]">
            <UsersICon />
            <div className="ml-[16px] flex flex-col">
              <div className="flex justify-between">
                <p className="text-lg font-semibold"> {t('account_list_switch')}</p>
                <button
                  className="absolute top-[6px] right-[6px] font-normal block w-9 h-9 leading-none hover:bg-gray-200 hover:rounded-full"
                  onClick={() => setOpenModalSetting(false)}
                >
                  ✕
                </button>
              </div>
              <p className="text-sm">{t('note_account_list')}</p>
            </div>
          </header>

          <main className="flex-1 h-[calc(100vh-150px)]">
            <Main setOpenModalSetting={setOpenModalSetting} sportsBook={sportsBook} />
          </main>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default AccountListSwitch
