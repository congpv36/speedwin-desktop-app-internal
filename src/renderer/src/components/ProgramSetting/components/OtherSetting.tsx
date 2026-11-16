import React, { useContext } from 'react'
import { useTranslation } from 'react-i18next'

import { Checkbox } from '@renderer/components/ui/checkbox'
import { BetSettingContext } from '@renderer/context/BetSettingContext'

const OtherSetting = () => {
  const { t } = useTranslation('main')
  const context = useContext(BetSettingContext)
  if (!context) return null

  const { otherSetting, setOtherSetting } = context.OtherSetting
  const isOther = !!otherSetting.isOther

  const toggleOthers = () => setOtherSetting({ ...otherSetting, isOther: isOther ? 0 : 1 })

  const toggleBet = (key: keyof typeof otherSetting, exclusiveKey?: keyof typeof otherSetting) => {
    if (!isOther) return
    const updated = {
      ...otherSetting,
      [key]: otherSetting[key] ? 0 : 1,
      ...(exclusiveKey && !otherSetting[key] ? { [exclusiveKey]: 0 } : {})
    }
    setOtherSetting(updated)
  }

  // Configuration for checkbox items
  const checkboxConfigs = [
    {
      id: 'betUnderFirstId',
      name: 'betUnderFirst',
      labelKey: 'bet_under_first',
      key: 'isBetUnderSelected' as keyof typeof otherSetting,
      exclusive: 'isBetOverSelected' as keyof typeof otherSetting,
      checked: !!otherSetting.isBetUnderSelected,
      disabled: !isOther,
      onChange: () => toggleBet('isBetUnderSelected', 'isBetOverSelected')
    },
    {
      id: 'betPutFirstId',
      name: 'betPutFirst',
      labelKey: 'bet_put_first',
      key: 'isBetPutSelected' as keyof typeof otherSetting,
      exclusive: 'isBetEatSelected' as keyof typeof otherSetting,
      checked: !!otherSetting.isBetPutSelected,
      disabled: !isOther,
      onChange: () => toggleBet('isBetPutSelected', 'isBetEatSelected')
    },
    {
      id: 'betOverFirstId',
      name: 'betOverFirst',
      labelKey: 'bet_over_first',
      key: 'isBetOverSelected' as keyof typeof otherSetting,
      exclusive: 'isBetUnderSelected' as keyof typeof otherSetting,
      checked: !!otherSetting.isBetOverSelected,
      disabled: !isOther,
      onChange: () => toggleBet('isBetOverSelected', 'isBetUnderSelected')
    },
    {
      id: 'betEatFirstId',
      name: 'betEatFirst',
      labelKey: 'bet_eat_first',
      key: 'isBetEatSelected' as keyof typeof otherSetting,
      exclusive: 'isBetPutSelected' as keyof typeof otherSetting,
      checked: !!otherSetting.isBetEatSelected,
      disabled: !isOther,
      onChange: () => toggleBet('isBetEatSelected', 'isBetPutSelected')
    }
  ] as const

  return (
    <div className="grid grid-cols-1 gap-4 mb-4 border-b border-t border-b-border-default border-t-border-border-b-border-default overflow-hidden">
      <div className="flex flex-col space-y-6 p-4 pl-0">
        <div className="flex overflow-hidden ">
          <div className="text-sm font-semibold mr-[200px]">{t('other_setting')}</div>
          <div className="w-[400px] flex flex-shrink-0 overflow-hidden gap-2">
            <div className="w-[120px] flex-shrink-0 overflow-hidden">
              <label className="ml-[10px] inline-flex items-center whitespace-nowrap">
                <Checkbox
                  name="otherId"
                  id="otherId"
                  checked={isOther}
                  onCheckedChange={toggleOthers}
                />
                <span className="ml-1 text-sm font-medium">{t('others')}</span>
              </label>
            </div>
            <div className="w-[300px] flex-shrink-0 overflow-hidden">
              <div className="grid grid-cols-2 gap-4">
                {checkboxConfigs.map((config) => (
                  <label key={config.id} className="inline-flex items-center whitespace-nowrap">
                    <Checkbox
                      name={config.name}
                      id={config.id}
                      checked={config.checked}
                      disabled={config.disabled}
                      onCheckedChange={config.onChange}
                    />
                    <span className="ml-1 text-sm font-medium">{t(config.labelKey)}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default React.memo(OtherSetting)
