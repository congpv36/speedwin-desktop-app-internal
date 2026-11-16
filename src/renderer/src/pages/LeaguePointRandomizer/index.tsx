import { useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle } from 'lucide-react'

import AddLeague from '@renderer/components/LeaguePointRandomizer/AddLeague'
import Main from '@renderer/components/LeaguePointRandomizer/Main'
import { Button } from '@renderer/components/ui/button'
import { LeaguePointRandomizerContext } from '@renderer/context/LeaguePointRandomizerContext'
import DocumentCurrencyDollar from '@renderer/icons/dollar'

export default function LeaguePointRandomizer() {
  const context = useContext(LeaguePointRandomizerContext)
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')

  if (!context) return null

  const { listSelectedLeague, setListSelectedLeague } = context

  const [showSaveSuccess, setShowSaveSuccess] = useState(false)
  const [messageSuccess, setMessageSuccess] = useState<string | null>(null)

  const reset = () => {
    setListSelectedLeague([])
    setMessageSuccess(t('all_changes_reset'))
    setShowSaveSuccess(true)
    setTimeout(() => setShowSaveSuccess(false), 2000)
  }

  const save = () => {
    setMessageSuccess(tc('save_success'))
    setShowSaveSuccess(true)
    setTimeout(() => setShowSaveSuccess(false), 2000)
    window.electron.ipcRenderer.send('SaveLeaguePointRandomizer', listSelectedLeague)
  }

  const handleCancel = () => {
    window.history.back()
  }
  return (
    <>
      <div className="bg-layout-color flex flex-col overflow-auto custom-scrollbar">
        <div className="min-w-[800px]">
          <div className="px-[16px] h-[52px] border-y border-border-default flex justify-between items-center  overflow-hidden">
            <div className="flex items-center gap-1  text-sm whitespace-nowrap flex-shrink-0 font-medium">
              <DocumentCurrencyDollar className={'size-4'} />
              <p className="text-sm font-medium">{t('league_point_randomizer')}</p>
            </div>

            <div className="flex justify-end space-x-2 r-5 flex-shrink-0">
              <Button
                variant="bordered-white"
                className=" whitespace-nowrap bg-white border-border-default hover:border-gray-400"
                onClick={reset}
              >
                {tc('reset_all_changes')}
              </Button>
              <Button
                variant="bordered-white"
                className="border-border-default bg-white hover:border-gray-400  px-3 py-1.5 w-32"
                onClick={handleCancel}
              >
                {tc('cancel')}
              </Button>

              <Button onClick={save} className="whitespace-nowrap w-32">
                {tc('save')}
              </Button>
            </div>
          </div>
          <div className="flex gap-4 mr-4 ">
            <div className="w-3/5 min-w-[260px] border border-l-0 border-t-0 border-border-default flex-shrink-0 bg-white">
              <Main />
            </div>
            <div className="w-2/5 border-b-border-default">
              <AddLeague />
            </div>
          </div>
        </div>
      </div>
      {showSaveSuccess && (
        <div className="fixed top-[5%] right-[2%] bg-green-500 text-white px-4 py-2 rounded-md shadow-lg flex items-center z-50 animate-pulse">
          <CheckCircle className="w-5 h-5 mr-2" />
          <span>{messageSuccess}</span>
        </div>
      )}
    </>
  )
}
