import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle } from 'lucide-react'

import UnionFlag from '@renderer/icons/union-flag'
import ViFlag from '@renderer/icons/vi-flag'
import ZhFlag from '@renderer/icons/zh-flag'

import { DEFAULT_LANGUAGE, LanguageType } from '@shared/common/constants'
import { SettingType } from '@shared/common/types'

import { Button } from '../ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'

export default function Language() {
  const { t, i18n } = useTranslation('common')
  const { t: tl } = useTranslation('layout')

  const languages = [
    {
      value: 'en',
      label: t('english'),
      flag: <UnionFlag />
    },
    {
      value: 'zh',
      label: t('chinese'),
      flag: <ZhFlag />
    },
    {
      value: 'vi',
      label: t('vietnamese'),
      flag: <ViFlag />
    }
  ]

  const [language, setLanguage] = useState<LanguageType>(DEFAULT_LANGUAGE)

  const [showSaveSuccess, setShowSaveSuccess] = useState(false)
  const [messageSuccess, setMessageSuccess] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      const setting = (await window.electron.ipcRenderer.invoke('GetDataSetting')) as SettingType

      setLanguage(setting.language as LanguageType)
    }

    fetchData()

    return () => {
      window.electron.ipcRenderer.removeAllListeners('GetDataSetting')
    }
  }, [])

  const handleOk = async () => {
    await i18n.changeLanguage(language)

    setShowSaveSuccess(true)
    setMessageSuccess(t('save_success'))

    window.electron.ipcRenderer.send('SaveSettingLanguage', { language })

    setTimeout(() => {
      setShowSaveSuccess(false)
    }, 1500)
  }

  const handleCancel = () => {
    window.history.back()
  }

  return (
    <div className="bg-layout-color flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-auto min-h-0 py-2 custom-scrollbar">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-1 mb-4 overflow-hidden">
            <div className="flex flex-col space-y-6 pl-0">
              <div className="flex pl-0 pb-2 border-b border-border-default ">
                <div className=" font-semibold  w-[300px]">{tl('language')}</div>

                <div className="flex justify-center">
                  <div className="w-[200px] flex-shrink-0">
                    <Select
                      value={language}
                      onValueChange={(value: LanguageType) => setLanguage(value)}
                    >
                      <SelectTrigger className=" border-border-default pr-2 bg-white">
                        <SelectValue />
                      </SelectTrigger>

                      <SelectContent className="border-border-default">
                        {languages.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            <div className="flex items-center gap-4 text-sm">
                              {item.flag}
                              <span>{item.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="h-[53px] flex justify-end space-x-2 py-3 px-5 overflow-hidden flex-shrink-0 border-t border-border-default">
        <Button
          variant="bordered-white"
          className="border-border-default text-text-default bg-white hover:border-gray-400 px-3 py-1.5 w-32"
          onClick={handleCancel}
        >
          {t('cancel')}
        </Button>

        <Button onClick={handleOk} className="whitespace-nowrap flex-shrink-0 w-32">
          {t('save')}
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
