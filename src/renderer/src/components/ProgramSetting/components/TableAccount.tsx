import { useTranslation } from 'react-i18next'

import { Checkbox } from '@renderer/components/ui/checkbox'
import { InputNumber } from '@renderer/components/ui/input-number'
import { updateTableAccount } from '@renderer/lib/updateTableAccount'

import { getThemeClass } from '@shared/common/constants'

const TableAccount = ({ listCombination, setListCombination }) => {
  const { t } = useTranslation('main')
  const updateData = (dataUpdate) => {
    setListCombination((prev) => {
      return updateTableAccount(prev, dataUpdate)
    })
  }

  return (
    <div className=" overflow-hidden h-[400px] ">
      <div className="overflow-auto h-full custom-scrollbar">
        <table className="w-full min-w-[800px]">
          <thead className=" sticky top-0 z-10 ">
            <tr className="border-b border-border-default">
              <th className="px-3 py-1.5 text-left text-sm font-medium w-[20px]">#</th>
              <th className="px-1 py-1.5 text-left text-sm font-medium w-[20px]">
                {t('account_1')}
              </th>
              <th className="px-1 py-1.5 text-center text-sm font-medium w-[20px]">{t('check')}</th>
              <th className="px-1 py-1.5 text-left text-sm font-medium w-[80px]">{t('from')}</th>
              <th className="px-4 py-1.5 text-left text-sm font-medium w-[80px]">{t('to')}</th>
              <th className="px-1 py-1.5 text-left text-sm font-medium w-[20px]">
                {t('account_2')}
              </th>
              <th className="px-1 py-1.5 text-center text-sm font-medium w-[20px]">{t('check')}</th>
              <th className="px-1 py-1.5 text-left text-sm font-medium w-[80px]">{t('from')}</th>
              <th className="px-1 py-1.5 text-left text-sm font-medium w-[80px]">{t('to')}</th>
            </tr>
          </thead>

          <tbody>
            {listCombination.map((accountPair, index) => (
              <tr
                key={accountPair.id}
                className="border-b border-border-default hover:bg-hover-default/50"
              >
                <td className="px-3 py-2 text-sm">{index + 1}</td>

                <td className="px-1 py-2 text-sm truncate">
                  <span className={`${getThemeClass('text')} font-semibold`}>
                    {accountPair.account1.platform}
                  </span>
                  <span className="text-sm font-medium">__ {accountPair.account1.loginID}</span>
                </td>

                {/* Account 1 - Check */}
                <td className="px-1 py-2 text-center">
                  <Checkbox
                    checked={Boolean(accountPair.account1.checkOdd)}
                    onCheckedChange={(checked) => {
                      updateData({
                        id: accountPair.id,
                        account1: {
                          checkOdd: Number(checked)
                        }
                      })
                    }}
                    onClick={(e) => e.stopPropagation()}
                  />
                </td>

                {/* Account 1 - From */}
                <td className="px-1 py-2">
                  <InputNumber
                    value={Number(accountPair.account1.oddFrom)}
                    onChange={(value) => {
                      updateData({
                        id: accountPair.id,
                        account1: {
                          oddFrom: Number(value)
                        }
                      })
                    }}
                    precision={2}
                    step={0.1}
                    min={-1}
                    max={1}
                    onClick={(e) => e.stopPropagation()}
                  />
                </td>

                {/* Account 1 - To */}
                <td className="px-1 py-2">
                  <InputNumber
                    value={Number(accountPair.account1.oddTo)}
                    onChange={(value) => {
                      updateData({
                        id: accountPair.id,
                        account1: {
                          oddTo: Number(value)
                        }
                      })
                    }}
                    precision={2}
                    step={0.1}
                    min={-1}
                    max={1}
                    onClick={(e) => e.stopPropagation()}
                  />
                </td>

                {/* Account 2 */}
                <td className="px-1 py-2 text-sm truncate">
                  <span className={`${getThemeClass('text')} font-semibold`}>
                    {accountPair.account2.platform}
                  </span>
                  <span className="text-sm font-medium">__ {accountPair.account2.loginID}</span>
                </td>

                {/* Account 2 - Check */}
                <td className="px-1 py-2 text-center">
                  <Checkbox
                    checked={Boolean(accountPair.account2.checkOdd)}
                    onCheckedChange={(checked) => {
                      updateData({
                        id: accountPair.id,
                        account2: {
                          checkOdd: Number(checked)
                        }
                      })
                    }}
                    onClick={(e) => e.stopPropagation()}
                  />
                </td>

                {/* Account 2 - From */}
                <td className="px-1 py-2">
                  <InputNumber
                    value={Number(accountPair.account2.oddFrom)}
                    onChange={(value) => {
                      updateData({
                        id: accountPair.id,
                        account2: {
                          oddFrom: Number(value)
                        }
                      })
                    }}
                    precision={2}
                    step={0.1}
                    min={-1}
                    max={1}
                    onClick={(e) => e.stopPropagation()}
                  />
                </td>

                {/* Account 2 - To */}
                <td className="px-1 py-2">
                  <InputNumber
                    value={Number(accountPair.account2.oddTo) || 1.0}
                    onChange={(value) => {
                      updateData({
                        id: accountPair.id,
                        account2: {
                          oddTo: Number(value)
                        }
                      })
                    }}
                    precision={2}
                    step={0.1}
                    min={-1}
                    max={1}
                    onClick={(e) => e.stopPropagation()}
                  />
                </td>
              </tr>
            ))}

            {listCombination.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-gray-500 text-sm">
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

export default TableAccount
