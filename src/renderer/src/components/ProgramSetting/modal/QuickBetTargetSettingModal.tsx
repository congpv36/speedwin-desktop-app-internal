import React, { Dispatch, SetStateAction, useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@renderer/components/ui/button'
import { AccountPairContext } from '@renderer/context/AccountPairContext'
import { cleanDataQuickBetTargetSetting } from '@renderer/lib/cleanDataQuickBetTargetSetting'
import { generateTargetAccountData } from '@renderer/lib/generateAccountData'

import AccountCombinationPair from '../components/AccountCombinationPair'
import TargetAccount from '../components/TargetAccount'

const QuickBetTargetSettingModal = ({
  setShowQuickBetTargetSetting
}: {
  setShowQuickBetTargetSetting: Dispatch<SetStateAction<boolean>>
}) => {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const { Combination } = useContext(AccountPairContext)
  const { listAccountPair, setListAccountPair } = Combination

  const [listCombination, setListCombination] = useState(() => {
    return listAccountPair.map((item) => ({
      ...item,
      check: false
    }))
  })

  const [targetA, setTargetA] = useState(false)
  const [targetB, setTargetB] = useState(false)
  const [dataTarget, setDataTarget] = useState({
    targetA: { ...generateTargetAccountData() },
    targetB: { ...generateTargetAccountData() }
  })
  const handleCancel = () => {
    setShowQuickBetTargetSetting(false)
  }
  const save = () => {
    const noTargetSelected = !targetA && !targetB
    const noCombinationChecked = listCombination.every((item) => !item.check)

    if (noTargetSelected || noCombinationChecked) {
      setShowQuickBetTargetSetting(false)
      return
    }

    setListAccountPair(
      cleanDataQuickBetTargetSetting(listCombination, dataTarget, targetA, targetB)
    )
    setShowQuickBetTargetSetting(false)
  }

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-7xl w-full max-h-[90vh] flex flex-col">
          <div className="px-6 py-4 border-b border-border-default">
            <h2 className="text-base font-bold">{t('account_combination_bet_target_settings')}</h2>
            <div className="text-xs font-medium">{t('configure_bet_target_settings')}</div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            <div className="w-4/12 border-r border-border-default flex flex-col">
              <div className="px-4 py-2 text-sm font-semibold border-b border-border-default ">
                {t('combination_list')}
              </div>
              <div className="flex-1 overflow-y-auto">
                <AccountCombinationPair
                  listCombination={listCombination}
                  setListCombination={setListCombination}
                />
              </div>
            </div>

            <div className="w-8/12 flex flex-col">
              <div className="px-4 py-2 border-b border-border-default text-sm font-semibold ">
                {t('settings')}
              </div>
              <div className="flex-1 overflow-y-auto">
                <div className="flex overflow-x-auto">
                  <TargetAccount
                    typeAccount="targetA"
                    target={targetA}
                    setTarget={setTargetA}
                    dataTarget={dataTarget}
                    setDataTarget={setDataTarget}
                  />
                  <TargetAccount
                    typeAccount="targetB"
                    target={targetB}
                    setTarget={setTargetB}
                    dataTarget={dataTarget}
                    setDataTarget={setDataTarget}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-border-default">
            <div className="flex justify-end py-3 px-4">
              <div className="gap-3 flex">
                <Button
                  variant="outline"
                  onClick={handleCancel}
                  className=" border-border-default text-text-default hover:bg-transparent hover:border-gray-600  px-3 py-1.5 w-32"
                >
                  {tc('cancel')}
                </Button>
                <Button onClick={save} className="px-3 py-1.5 w-32 text-white">
                  {tc('save')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
export default React.memo(QuickBetTargetSettingModal)
