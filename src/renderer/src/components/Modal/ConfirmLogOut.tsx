import { useTranslation } from 'react-i18next'

import LogOut02 from '@renderer/icons/log-out-02'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'

export function ConfirmLogOut({ openConfirmLogOut, setOpenConfirmLogOut }) {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  const quitApp = () => {
    window.electron.ipcRenderer.send('QuitApp')
  }

  return (
    <AlertDialog open={openConfirmLogOut} onOpenChange={setOpenConfirmLogOut}>
      <AlertDialogContent className="rounded-[12px] h-[170px] w-[328px] border-none p-[20px] ">
        <AlertDialogHeader className="relative">
          <AlertDialogTitle className="flex items-center">
            <LogOut02 />
            <div className="ml-[16px] flex flex-col">
              <div className="flex justify-between">
                <p className="font-bold">{t('quit_this_program?')}</p>
                <button
                  className="absolute top-[-15px] right-[-15px] font-normal block w-9 h-9 leading-none  hover:bg-gray-200 hover:rounded-full"
                  onClick={() => setOpenConfirmLogOut(false)}
                >
                  ✕
                </button>
              </div>
            </div>
          </AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter className=" flex gap-[20px] items-end">
          <AlertDialogAction
            className="bg-[#F04438] text-base border-none flex-1 h-[37px] font-semibold hover:bg-[#f04438e0] flex justify-center items-center"
            onClick={quitApp}
          >
            {tCommon('yes')}
          </AlertDialogAction>
          <AlertDialogCancel
            onClick={() => setOpenConfirmLogOut(false)}
            className="hover:bg-layout-color text-base border border-border-default flex-1 h-[37px] font-semibold hover:border-gray-400 flex justify-center items-center"
          >
            {tCommon('cancel')}
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
