import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Input } from '@renderer/components/ui/input'
import { InputNumber } from '@renderer/components/ui/input-number'
import { Label } from '@renderer/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@renderer/components/ui/radio-group'
import { SwitchCustom } from '@renderer/components/ui/switch'

import { AmountRounderSettingType } from '@shared/common/types'

const AccountRounder = ({ typeAccount, amountRounders, setAmountRounders }) => {
  const { t } = useTranslation('main')
  const data: AmountRounderSettingType =
    typeAccount === 'account1'
      ? amountRounders.account1.amountRounderSetting
      : amountRounders.account2.amountRounderSetting

  const [testRoundingValue, setTestRoundingValue] = useState('4789')
  const [showAlertMsg, setShowAlertMsg] = useState(false)
  const [numberTest, setNumberTest] = useState<string | null>(null)

  const updateData = (filed: string, value: number | string) => {
    setAmountRounders((prev) => {
      const updatedData = {
        ...prev,
        [typeAccount]: {
          ...prev[typeAccount],
          amountRounderSetting: {
            ...prev[typeAccount].amountRounderSetting,
            [filed]: value
          }
        }
      }
      return updatedData
    })
  }

  const testRounder = () => {
    if (!testRoundingValue) return

    const amount = parseFloat(testRoundingValue)
    const roundValue = Number(data.roundValue)
    let result = amount

    switch (data.roundType) {
      case 'roundDown':
        result = Math.floor(amount / roundValue) * roundValue
        break
      case 'roundUp':
        result = Math.ceil(amount / roundValue) * roundValue
        break
      case 'auto':
        result = Math.round(amount / roundValue) * roundValue
        break
    }

    setNumberTest(result.toString())
    setShowAlertMsg(true)
  }

  return (
    <div className="flex-1 mx-2 my-4 border border-border-default rounded-xl min-w-[200px]">
      <div className="flex flex-col gap-3 p-3">
        <div className="font-medium text-sm">
          {typeAccount === 'account1' ? t('account_1') : t('account_2')}
        </div>
        <div className="flex items-center space-x-2">
          <SwitchCustom
            value={data.rounder}
            onCheckedChange={(value) => {
              updateData('rounder', Number(value))
            }}
          />
          <Label htmlFor="amount-rounder-enabled" className=" cursor-pointer text-sm">
            {t('enabled')}
          </Label>
        </div>

        {/* Settings Content */}
        <div className={`space-y-3 `}>
          {/* Round Type */}
          <div className="space-y-2">
            <Label className=" text-sm">{t('round_type')}</Label>
            <RadioGroup
              disabled={!data.rounder}
              value={data.roundType}
              onValueChange={(value) => updateData('roundType', value)}
              className="space-y-2"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="roundDown" id="round-down" />
                <Label htmlFor="round-down" className=" cursor-pointer text-sm">
                  {t('round_down')}
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="roundUp" id="round-up" />
                <Label htmlFor="round-up" className=" cursor-pointer text-sm">
                  {t('round_up')}
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="auto" id="auto" />
                <Label htmlFor="auto" className=" cursor-pointer text-sm">
                  {t('auto')}
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Rounding Number */}
          <div className="space-y-2">
            <Label className=" text-sm">{t('rounding_number')}</Label>
            <InputNumber
              disabled={!data.rounder}
              value={Number(data.roundValue)}
              onChange={(value) => {
                updateData('roundValue', Number(value).toString())
              }}
              min={1}
              max={7}
              precision={0}
              className="w-20"
            />
          </div>

          {/* Test Rounding */}
          <div className="text-sm mb-1">{t('test_rounding')}</div>
          <div className="relative">
            <Input
              disabled={!data.rounder}
              value={testRoundingValue}
              onChange={(e) => {
                const value = e.target.value
                if (/^\d*$/.test(value)) {
                  setTestRoundingValue(value)
                }
              }}
              button={{
                text: t('test'),
                onClick: testRounder
              }}
            />
            {showAlertMsg && (
              <div className="absolute top-[-30px] right-[-5px]  bg-blue-100 border border-blue-300 rounded px-2 py-1 text-sm text-blue-800 whitespace-nowrap">
                {t('result')} {numberTest}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default React.memo(AccountRounder)
