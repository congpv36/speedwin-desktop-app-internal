import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'

import QuickLineRangeSettingsModal from '@renderer/components/ProgramSetting/modal/QuickLineRangeSettingsModal'
import { Checkbox } from '@renderer/components/ui/checkbox'
import { Label } from '@renderer/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@renderer/components/ui/radio-group'

import { DetailedSettingsSection } from './DetailedSettingSection'

const TargetAccount = ({ typeAccount, target, setTarget, dataTarget, setDataTarget }) => {
  const { t } = useTranslation('main')
  const labelText = typeAccount == 'targetA' ? t('bet_target_a') : t('bet_target_b')
  const data = dataTarget[`${typeAccount}`]

  const [showPopupLineRangeSetting, setShowPopupLineRangeSetting] = useState(false)
  const [currentLineKey, setCurrentLineKey] = useState('')

  const updateGeneralSetting = (value: string) => {
    setDataTarget((prev) => {
      return {
        ...prev,
        [typeAccount]: {
          ...prev[typeAccount],
          generalSetting: value
        }
      }
    })
  }

  const handleShowPopupLineRange = (key: string) => {
    setCurrentLineKey(key)
    setShowPopupLineRangeSetting(true)
  }

  return (
    <div className="flex-1 mx-2 my-4 border border-border-default rounded-xl min-w-[250px]">
      <div className="flex cursor-pointer gap-2 items-center p-3 rounded-b-none rounded-xl">
        <Checkbox
          id={`target${typeAccount}`}
          checked={target}
          onCheckedChange={setTarget}
          className="cursor-pointer"
        />
        <label htmlFor={`target${typeAccount}`} className="cursor-pointer font-semibold text-sm">
          {labelText}
        </label>
      </div>
      <div className="flex flex-col gap-2 p-3">
        <div className="font-semibold text-sm">{t('general_settings_label')}</div>
        <RadioGroup
          disabled={!target}
          onValueChange={(value) => {
            updateGeneralSetting(value)
          }}
          className="flex justify-center items-center gap-4"
        >
          <div className="flex items-center gap-1">
            <RadioGroupItem
              value="BetAll"
              checked={data?.generalSetting === 'BetAll'}
              id={`BetAllTarget_${typeAccount}`}
            />
            <Label htmlFor={`BetAllTarget_${typeAccount}`}>{t('bet_all')}</Label>
          </div>
          <div className="flex items-center gap-1">
            <RadioGroupItem
              value="NoBet"
              id={`NoBetTarget_${typeAccount}`}
              checked={data?.generalSetting === 'NoBet'}
            />
            <Label htmlFor={`NoBetTarget_${typeAccount}`}>{t('no_bet')}</Label>
          </div>
          <div className="flex items-center gap-1">
            <RadioGroupItem
              value="BetSelected"
              id={`SelectBetTarget_${typeAccount}`}
              checked={data?.generalSetting === 'BetSelected'}
            />
            <Label htmlFor={`SelectBetTarget_${typeAccount}`}>{t('bet_selected')}</Label>
          </div>
        </RadioGroup>

        <DetailedSettingsSection
          disable={!target}
          typeAccount={typeAccount}
          dataTarget={dataTarget}
          setDataTarget={setDataTarget}
          handleShowPopupLineRange={handleShowPopupLineRange}
        />

        {showPopupLineRangeSetting && (
          <QuickLineRangeSettingsModal
            setShowAmountRounderSetting={setShowPopupLineRangeSetting}
            typeAccount={typeAccount}
            lineKey={currentLineKey}
            dataTarget={dataTarget}
            setDataTarget={setDataTarget}
          />
        )}
      </div>
    </div>
  )
}
export default React.memo(TargetAccount)
