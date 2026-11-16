import { useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle } from 'lucide-react'

import { BetSettingContext } from '@renderer/context/BetSettingContext'

import { Button } from '../ui/button'
import InputRangePlatform from './components/InputRangePlatform'
import OtherSetting from './components/OtherSetting'

export default function BetSetting() {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const context = useContext(BetSettingContext)
  if (!context) return null

  const { listRangePlatform, setListRangePlatform } = context.RangePlatform
  const { otherSetting } = context.OtherSetting
  const [showSaveSuccess, setShowSaveSuccess] = useState(false)
  const [messageSuccess, setMessageSuccess] = useState<string | null>(null)

  const reset = () => {
    setListRangePlatform((prev) =>
      prev.map((item) => ({
        ...item,
        valueRange: 0
      }))
    )
  }

  const save = () => {
    window.electron.ipcRenderer.send('DataBetSetting', {
      rangePlatforms: listRangePlatform,
      otherSetting
    })

    setShowSaveSuccess(true)
    setMessageSuccess(tc('save_success'))
    setTimeout(() => {
      setShowSaveSuccess(false)
    }, 1500)
  }

  const handleCancel = () => {
    window.history.back()
  }

  return (
    <div className="bg-layout-color flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-auto min-h-0  py-2 custom-scrollbar">
        <div className="min-w-[800px]">
          <h1 className="text-base font-semibold mb-5 border-b border-b-border-default whitespace-nowrap">
            {t('priority_manager')}
          </h1>
          <div className="flex-1 pb-5 pr-8 border-b-border-default overflow-hidden">
            <InputRangePlatform />
          </div>
          <div className="flex-1 pb-5 border-b-border-default overflow-hidden">
            <OtherSetting />
          </div>
        </div>
      </div>

      {/* Fixed footer */}
      <div className="h-[53px] flex justify-end space-x-2 py-3 px-5 flex-shrink-0 border-t border-border-default bg-layout-color">
        <Button
          variant="bordered-white"
          className=" flex-shrink-0 border-border-default text-text-default bg-white hover:border-gray-400 "
          onClick={reset}
        >
          {tc('reset_all_changes')}
        </Button>
        <Button
          variant="bordered-white"
          className="border-red whitespace-nowrap flex-shrink-0 text-text-default bg-white border-border-default hover:border-gray-400 w-32"
          onClick={handleCancel}
        >
          {tc('cancel')}
        </Button>

        <Button
          onClick={save}
          className="whitespace-nowrap flex-shrink-0 border-border-default hover:border-gray-400 w-32"
        >
          {tc('save')}
        </Button>
      </div>

      {showSaveSuccess && (
        <div className="fixed top-[5%] right-[2%] bg-green-500 text-white px-4 py-2 rounded-md shadow-lg flex items-center z-50 animate-pulse">
          <CheckCircle className="w-5 h-5 mr-2" />
          <span>{messageSuccess}</span>
        </div>
      )}
    </div>
  )
}
