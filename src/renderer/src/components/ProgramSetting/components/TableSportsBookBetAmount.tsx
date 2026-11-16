import { useTranslation } from 'react-i18next'

import { InputNumber } from '@renderer/components/ui/input-number'

import { getThemeClass } from '@shared/common/constants'

const TableSportsBookBetAmount = ({ listCombination, setListPlatform }) => {
  const { t } = useTranslation('main')
  const updateData = (platform: string, type: string, value: number | string) => {
    setListPlatform((prev) =>
      prev.map((item) => {
        if (item.platform === platform) {
          return {
            ...item,
            [type]: value
          }
        }
        return item
      })
    )
  }

  return (
    <div className=" overflow-hidden h-full">
      <div className="overflow-auto h-full custom-scrollbar">
        <table className="w-full min-w-[300px]">
          <thead className=" sticky top-0 z-10">
            <tr className="border-b border-border-default">
              <th className="px-4 py-1.5 font-medium text-sm text-left min-w-[120px]">
                {t('sportsbook')}
              </th>
              <th className="px-1 py-1.5 font-medium text-sm text-left min-w-[120px]">
                {t('bet_amount')}
              </th>
            </tr>
          </thead>

          <tbody>
            {listCombination.map((platformInfo, index) => {
              return (
                <tr key={index} className="border-b border-border-default">
                  <td className="px-2 text-sm font-medium whitespace-nowrap dark:text-white">
                    <div
                      className={`${getThemeClass('text')} flex items-center pl-2 font-semibold`}
                    >
                      {platformInfo.platform}
                    </div>
                  </td>

                  <td className="px-2 py-2 whitespace-nowrap dark:text-white">
                    <InputNumber
                      min={0}
                      precision={0}
                      step={100}
                      value={Number(platformInfo.betAmount)}
                      onChange={(value) => updateData(platformInfo.platform, 'betAmount', value)}
                      className="min-w-[80px] text-xs"
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default TableSportsBookBetAmount
