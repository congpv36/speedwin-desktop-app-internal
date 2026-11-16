import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Checkbox } from '@renderer/components/ui/checkbox'
import { InputNumber } from '@renderer/components/ui/input-number'
import { updateTableAccountQuickAmount } from '@renderer/lib/updateTableAccountQuickAmount'

import { getThemeClass } from '@shared/common/constants'

const TableAccountBetAmount = ({ listCombination, setListCombination }) => {
  const { t } = useTranslation('main')
  const updateData = (dataUpdate) => {
    setListCombination((prev) => {
      return updateTableAccountQuickAmount(prev, dataUpdate)
    })
  }
  const [selectAll, setSelectAll] = useState(false)
  const updateSelectAll = (checked): void => {
    setSelectAll(checked)
    setListCombination((prev) =>
      prev.map((item) => {
        return { ...item, check: checked }
      })
    )
  }
  return (
    <div className=" border-border-default h-full flex flex-col">
      <div className="px-4 py-2 border-b border-border-default">
        <div className="flex items-center gap-3">
          <Checkbox
            id="checkAll"
            checked={selectAll}
            onCheckedChange={(checked) => {
              updateSelectAll(checked)
            }}
          />
          <label htmlFor="checkAll" className="cursor-pointer text-sm font-medium">
            {t('combination_list')}
          </label>
        </div>
      </div>
      <div className="flex-1 overflow-auto custom-scrollbar">
        <table className="w-full min-w-[600px]">
          <thead className=" sticky top-0 z-10">
            <tr className="border-b border-border-default">
              <th className="px-2 py-1.5 text-left  text-sm font-medium min-w-[40px]"></th>
              <th className="px-2 py-1.5 text-left  text-sm font-medium min-w-[50px]">#</th>
              <th className="px-2 py-1.5 text-left  text-sm font-medium min-w-[120px]">
                {t('account_1')}
              </th>
              <th className="px-2 py-1.5 text-left  text-sm font-medium min-w-[100px]">
                {t('bet_amount')}
              </th>

              <th className="px-2 py-1.5 text-left  text-sm font-medium min-w-[120px]">
                {t('account_2')}
              </th>
              <th className="px-2 py-1.5 text-left  text-sm font-medium min-w-[100px]">
                {t('bet_amount')}
              </th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody>
            {listCombination.map((accountPair, index) => (
              <tr key={accountPair.id} className="border-b border-border-default">
                <td className="pl-4 pt-1  text-sm">
                  <Checkbox
                    id={accountPair.id}
                    checked={accountPair.check}
                    onCheckedChange={(checked) => {
                      updateData({
                        id: accountPair.id,
                        check: checked
                      })
                    }}
                  />
                </td>
                {/* Index */}
                <td className="px-2 py-2  text-sm">{index + 1}</td>

                {/* Account 1 */}
                <td className="px-1 py-2  text-sm truncate">
                  <span className={`${getThemeClass('text')}  font-semibold`}>
                    {accountPair.account1.platform}
                  </span>
                  <span>__ {accountPair.account1.loginID}</span>
                </td>

                {/* Account 1 - Amount */}
                <td className="px-2 py-2">
                  <InputNumber
                    value={Number(accountPair.account1.betAmount)}
                    onChange={(value) => {
                      updateData({
                        id: accountPair.id,
                        account1: {
                          betAmount: Number(value)
                        }
                      })
                    }}
                    precision={0}
                    step={100}
                    min={0}
                    className="min-w-[80px] text-xs"
                    onClick={(e) => e.stopPropagation()}
                  />
                </td>

                {/* Account 2 */}
                <td className="px-1 py-2  text-sm truncate">
                  <span className={`${getThemeClass('text')}  font-semibold`}>
                    {accountPair.account2.platform}
                  </span>
                  <span>__ {accountPair.account2.loginID}</span>
                </td>

                {/* Account 2 - Amount */}
                <td className="px-2 py-2">
                  <InputNumber
                    value={Number(accountPair.account2.betAmount)}
                    onChange={(value) => {
                      updateData({
                        id: accountPair.id,
                        account2: {
                          betAmount: Number(value)
                        }
                      })
                    }}
                    precision={0}
                    step={100}
                    min={0}
                    className="min-w-[80px] text-xs"
                    onClick={(e) => e.stopPropagation()}
                  />
                </td>
              </tr>
            ))}

            {listCombination.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                  {t('no_combinations_available')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default TableAccountBetAmount
