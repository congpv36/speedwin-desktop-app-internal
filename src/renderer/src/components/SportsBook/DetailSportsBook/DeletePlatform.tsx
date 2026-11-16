import { useTranslation } from 'react-i18next'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@renderer/components/ui/alert-dialog'
import QuestionMarkCircle from '@renderer/icons/question-mark-circle'
import Xmark from '@renderer/icons/x-mark'

export default function DeletePlatform({ sportsBook }) {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  const removePlatform = (namePlatform: string) => {
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i)
      if (key && key.includes(namePlatform)) {
        sessionStorage.removeItem(key)
        i--
      }
    }
    window.electron.ipcRenderer.send('DeletePlatform', namePlatform)
  }
  return (
    <div className="flex">
      <AlertDialog>
        <AlertDialogTrigger>
          <div className="border border-transparent p-[5px] hover:rounded-full hover:bg-gray-200 transition-all duration-800 ease-in-out">
            <Xmark className="text-red-color cursor-pointer stroke-1 stroke-current" />
          </div>
        </AlertDialogTrigger>

        <AlertDialogContent className="gap-0 p-0 w-[417px] h-[170px] rounded-lg border-none shadow-lg overflow-hidden">
          <AlertDialogHeader className="relative pt-6 pb-4">
            <div className="flex gap-4 justify-center items-center">
              <div className="flex-shrink-0">
                <div className="rounded-full flex items-center justify-center">
                  <QuestionMarkCircle className={`text-brand-color size-[53px]`} />
                </div>
              </div>

              <div className="min-w-0">
                <AlertDialogTitle className="text-lg font-bold mb-1">
                  {tCommon('confirmation')}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm text-text-default">
                  {t('are_you_sure_you_want_to_close')} [{sportsBook.platform}]?
                </AlertDialogDescription>
              </div>

              <AlertDialogCancel className="border-none  bg-transparent hover:bg-transparent focus:ring-0 focus:ring-offset-0 shadow-none">
                <div className="flex justify-between ">
                  <button
                    type="button"
                    className="absolute top-2 right-2 font-normal block w-9 h-9 leading-none  hover:bg-gray-200 hover:rounded-full"
                  >
                    ✕
                  </button>
                </div>
              </AlertDialogCancel>
            </div>
          </AlertDialogHeader>

          <AlertDialogFooter className="flex gap-3 p-6 pt-4">
            <div className="flex-1">
              <AlertDialogCancel className="w-full h-10 text-sm rounded-md border border-border-default hover:bg-transparent hover:border-gray-400">
                {tCommon('cancel')}
              </AlertDialogCancel>
            </div>

            <div className="flex-1">
              <button
                type="button"
                onClick={() => removePlatform(sportsBook.platform)}
                className="w-full h-10 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
              >
                {tCommon('delete')}
              </button>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
