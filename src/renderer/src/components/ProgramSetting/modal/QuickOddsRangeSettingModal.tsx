import React, { Dispatch, SetStateAction, useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@renderer/components/ui/button'
import { AccountPairContext } from '@renderer/context/AccountPairContext'
import { getPlatforms } from '@renderer/lib/getPlatforms'
import { updateOdds } from '@renderer/lib/updateOdds'
import { updateOddsByPlatform } from '@renderer/lib/updateOddsByPlatform'

import TableAccount from '../components/TableAccount'
import TableSportsBook from '../components/TableSportsBook'

const QuickOddsRangeSettingModal = ({
  setShowQuickOddsRangeSetting
}: {
  setShowQuickOddsRangeSetting: Dispatch<SetStateAction<boolean>>
}) => {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const { Combination } = useContext(AccountPairContext)
  const { listAccountPair, setListAccountPair } = Combination

  const [listCombination, setListCombination] = useState(listAccountPair)
  const [listPlatform, setListPlatform] = useState(() =>
    getPlatforms(listAccountPair, 'QuickOddsRangeSetting')
  )
  const handleCancel = () => {
    setShowQuickOddsRangeSetting(false)
  }

  const handleSave = () => {
    setListAccountPair(listCombination)
    setShowQuickOddsRangeSetting(false)
  }

  const handleUpdate = () => {
    const listPlatformNew = updateOdds(listPlatform)
    setListCombination((prev) => {
      return updateOddsByPlatform(prev, listPlatformNew)
    })
  }

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white  rounded-lg max-w-7xl w-full max-h-[90vh] flex flex-col">
          <div className="px-6 py-4 border-b border-border-default">
            <h2 className="text-base font-bold ">{t('account_combination_odds_range_settings')}</h2>
            <div className="text-xs font-medium">{t('configure_odds_range_settings')}</div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            <div className="w-2/3 border-r border-border-default flex flex-col">
              <div className="px-4 py-2  flex items-center border-b border-border-default text-sm font-semibold ">
                {t('combination_list')}
              </div>
              <div className="flex-1 overflow-y-auto">
                <TableAccount
                  listCombination={listCombination}
                  setListCombination={setListCombination}
                />
              </div>
            </div>

            <div className="w-1/3 flex flex-col">
              <div className="px-4 py-2  flex items-center border-b border-border-default   whitespace-nowrap text-sm font-semibold">
                {t('sportsbook_settings')}
              </div>
              <div className="flex-1 overflow-y-auto">
                <TableSportsBook listPlatform={listPlatform} setListPlatform={setListPlatform} />
              </div>
            </div>
          </div>

          <div className="border-t border-border-default">
            <div className="flex justify-between py-3 px-4">
              <div className="flex">
                <Button onClick={handleUpdate} className="border-border-default px-3 py-1.5 w-24 ">
                  {tc('update')}
                </Button>
              </div>
              <div className="gap-3 flex">
                <Button
                  variant="outline"
                  onClick={handleCancel}
                  className="text-text-default border-border-default  hover:bg-transparent hover:border-gray-400  px-3 py-1.5 w-32"
                >
                  {tc('cancel')}
                </Button>
                <Button onClick={handleSave} className=" px-3 py-1.5 w-32 ">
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
export default React.memo(QuickOddsRangeSettingModal)
