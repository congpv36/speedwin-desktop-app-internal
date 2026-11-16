import React, { useContext } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@renderer/components/ui/button'
import { PerMatchLimitSettingContext } from '@renderer/context/PerMatchLimitSettingContext'
import { validateAndUpdateData } from '@renderer/lib/validateAndUpdateData'

const FooterSave = () => {
  const context = useContext(PerMatchLimitSettingContext)
  const { t } = useTranslation('common')
  if (!context) return null

  const { showDisable, listPlatform } = context

  const handleSave = () => {
    const updatedListPlatform = listPlatform.map(validateAndUpdateData)
    window.electron.ipcRenderer.send('CloseSportsBookPerMatchLimitSetting', {
      enable: +showDisable,
      listPlatform: updatedListPlatform
    })
  }

  return (
    <Button
      variant="outline"
      className="bg-white border border-gray-400 border-solid h-6 w-20 hover:border-blue-500 leading-none mr-2 my-2 px-8"
      onClick={handleSave}
    >
      {t('ok')}
    </Button>
  )
}

export default React.memo(FooterSave)
