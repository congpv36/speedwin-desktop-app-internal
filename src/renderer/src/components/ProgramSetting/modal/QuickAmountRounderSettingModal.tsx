import React, { Dispatch, SetStateAction, useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@renderer/components/ui/button'
import { AccountPairContext } from '@renderer/context/AccountPairContext'
import { cleanDataQuickAmountRounderSetting } from '@renderer/lib/cleanDataQuickAmountRounderSetting'

import AccountCombinationPair from '../components/AccountCombinationPair'
import AccountRounder from '../components/AccountRounder'

const QuickAmountRounderSettingModal = ({
  setShowQuickAmountRounderSetting
}: {
  setShowQuickAmountRounderSetting: Dispatch<SetStateAction<boolean>>
}) => {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const { Combination } = useContext(AccountPairContext)
  const { listAccountPair, setListAccountPair } = Combination

  const [amountRounders, setAmountRounders] = useState({
    account1: { amountRounderSetting: { rounder: 0, roundType: 'roundDown', roundValue: '2' } },
    account2: { amountRounderSetting: { rounder: 0, roundType: 'roundDown', roundValue: '2' } }
  })

  const [listCombination, setListCombination] = useState(() => {
    return listAccountPair.map((item) => ({
      ...item,
      check: false
    }))
  })

  const handleCancel = () => {
    setShowQuickAmountRounderSetting(false)
  }

  const handleSave = () => {
    setListAccountPair(cleanDataQuickAmountRounderSetting(listCombination, amountRounders))
    setShowQuickAmountRounderSetting(false)
  }
  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
          <div className="px-6 py-4 border-b border-border-default">
            <h2 className="text-base font-bold ">
              {t('account_combination_amount_rounder_settings')}
            </h2>
            <div className="text-xs font-medium">{t('configure_amount_rounder_settings')}</div>
          </div>

          <div className="flex flex-1 ">
            <div className="w-1/2 border-r border-border-default flex flex-col">
              <div className="px-4 py-2 text-sm font-semibold border-b border-border-default">
                {t('combination_list')}
              </div>
              <div className="flex-1 overflow-y-auto">
                <AccountCombinationPair
                  listCombination={listCombination}
                  setListCombination={setListCombination}
                />
              </div>
            </div>

            <div className="w-1/2 flex flex-col">
              <div className="px-4 py-2 text-sm border-b border-border-default font-semibold  whitespace-nowrap">
                {t('sportsbook_settings')}
              </div>
              <div className="flex-1 overflow-y-auto">
                <div className="flex overflow-x-auto">
                  <AccountRounder
                    typeAccount="account1"
                    amountRounders={amountRounders}
                    setAmountRounders={setAmountRounders}
                  />
                  <AccountRounder
                    typeAccount="account2"
                    amountRounders={amountRounders}
                    setAmountRounders={setAmountRounders}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-border-default">
            <div className="flex justify-end py-4 px-6">
              <div className="gap-4 flex">
                <Button
                  variant="outline"
                  onClick={handleCancel}
                  className=" border-border-default text-text-default hover:bg-transparent hover:border-gray-400  px-3 py-1.5 w-32"
                >
                  {tc('cancel')}
                </Button>
                <Button onClick={handleSave} className=" px-3 py-1.5 w-32 text-white">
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
export default React.memo(QuickAmountRounderSettingModal)
