import React, { useContext } from 'react'
import { useTranslation } from 'react-i18next'
import BoxLabel from '@renderer/layouts/BoxLabel'

import CheckboxItem from '@renderer/components/BetSetting/CheckboxItem'
import { BetSettingContext } from '@renderer/context/BetSettingContext'

const OtherSetting = () => {
  const context = useContext(BetSettingContext)
  const { t } = useTranslation('main')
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

  const checkboxConfigs = [
    {
      id: 'betUnderFirstId',
      label: t('bet_under_first'),
      key: 'isBetUnderSelected',
      exclusive: 'isBetOverSelected'
    },
    {
      id: 'betPutFirstId',
      label: t('bet_put_first'),
      key: 'isBetPutSelected',
      exclusive: 'isBetEatSelected'
    },
    {
      id: 'betOverFirstId',
      label: t('bet_over_first'),
      key: 'isBetOverSelected',
      exclusive: 'isBetUnderSelected'
    },
    {
      id: 'betEatFirstId',
      label: t('bet_eat_first'),
      key: 'isBetEatSelected',
      exclusive: 'isBetPutSelected'
    }
  ] as const

  return (
    <BoxLabel label={t('other_setting')} className="w-full">
      <div className="pl-10 grid grid-cols-4 mt-3 mb-4">
        <div>
          <div className="flex gap-1">
            <input
              type="checkbox"
              id="otherId"
              checked={isOther}
              onChange={toggleOthers}
              className="cursor-pointer"
            />
            <label htmlFor="otherId" className="cursor-pointer">
              {t('others')}
            </label>
          </div>
        </div>
        {[0, 1].map((col) => (
          <div key={col}>
            {checkboxConfigs.slice(col * 2, col * 2 + 2).map(({ id, label, key, exclusive }) => (
              <CheckboxItem
                key={id}
                id={id}
                label={label}
                checked={!!otherSetting[key]}
                disabled={!isOther}
                onChange={() => toggleBet(key, exclusive)}
              />
            ))}
          </div>
        ))}
      </div>
    </BoxLabel>
  )
}

export default React.memo(OtherSetting)
