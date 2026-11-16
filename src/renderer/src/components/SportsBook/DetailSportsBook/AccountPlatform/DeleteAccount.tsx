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

function DeleteAccount({ deleteAccount }) {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  return (
    <AlertDialog>
      <AlertDialogTrigger>
        <button className="hover:text-red-color text-border-default transition-colors duration-200">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </button>
      </AlertDialogTrigger>

      <AlertDialogContent className="gap-0 p-0 w-[435px] h-[170px] fex items-start rounded-lg border-0 shadow-lg overflow-hidden">
        <AlertDialogHeader className="relative pt-6">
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
                {t('are_you_sure_you_want_to_delete_this_account')}
              </AlertDialogDescription>
            </div>

            <AlertDialogCancel className="border-none bg-transparent hover:bg-transparent focus:ring-0 focus:ring-offset-0 shadow-none">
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

        <AlertDialogFooter className="flex gap-3 px-6  pt-4">
          <div className="flex-1">
            <AlertDialogCancel className="w-full h-10 rounded-md border border-border-default hover:bg-transparent hover:border-gray-400">
              {tCommon('cancel')}
            </AlertDialogCancel>
          </div>
          <div className="flex-1">
            <button
              type="button"
              onClick={deleteAccount}
              className="w-full h-10 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
            >
              {tCommon('delete')}
            </button>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default DeleteAccount
