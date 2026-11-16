import React, { Dispatch, SetStateAction, useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@renderer/components/ui/button'
import { AccountPairContext } from '@renderer/context/AccountPairContext'
import { cleanDataQuickAmountSetting } from '@renderer/lib/cleanDataQuickAmountSetting'
import { getPlatforms } from '@renderer/lib/getPlatforms'
import { updateBetAmount } from '@renderer/lib/updateBetAmount'
import { updateListCombination } from '@renderer/lib/updateBetAmountQuickAmountSetting'

import TableAccountBetAmount from '../components/TableAccountBetAmount'
import TableSportsBookBetAmount from '../components/TableSportsBookBetAmount'

const QuickAmountSettingModal = ({
  setShowQuickAmountSetting
}: {
  setShowQuickAmountSetting: Dispatch<SetStateAction<boolean>>
}) => {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const { Combination } = useContext(AccountPairContext)
  const { listAccountPair, setListAccountPair } = Combination

  const [listCombination, setListCombination] = useState(listAccountPair)
  const [listPlatform, setListPlatform] = useState(() =>
    getPlatforms(listAccountPair, 'QuickAmountSetting')
  )
  const handleCancel = () => {
    setShowQuickAmountSetting(false)
  }
  const handleSave = () => {
    setListAccountPair(cleanDataQuickAmountSetting(listCombination))
    setShowQuickAmountSetting(false)
  }

  const handleUpdate = () => {
    const listPlatformNew = updateBetAmount(listPlatform)
    setListPlatform(listPlatformNew)
    setListCombination(updateListCombination(listCombination, listPlatformNew))
  }
  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] flex flex-col">
          <div className="px-6 py-4 border-b border-border-default">
            <p className="text-base font-bold ">{t('account_combination_bet_amount_settings')}</p>
            <p className="text-xs font-medium">{t('configure_bet_amount_settings')}</p>
          </div>

          <div className="flex flex-1 overflow-hidden">
            <div className="w-2/3 border-r border-border-default flex flex-col overflow-hidden">
              <TableAccountBetAmount
                listCombination={listCombination}
                setListCombination={setListCombination}
              />
            </div>

            <div className="w-1/3 flex flex-col overflow-hidden">
              <div className="px-4 py-2  text-sm font-semibold flex items-center border-b border-border-default whitespace-nowrap">
                {t('sportsbook_settings')}
              </div>
              <div className="flex-1 overflow-y-auto">
                <TableSportsBookBetAmount
                  setListPlatform={setListPlatform}
                  listCombination={listPlatform}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-border-default">
            <div className="flex justify-between py-4 px-6">
              <div className="flex">
                <Button onClick={handleUpdate} className=" px-3 py-1.5 w-24 text-white">
                  {tc('update')}
                </Button>
              </div>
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
export default React.memo(QuickAmountSettingModal)
