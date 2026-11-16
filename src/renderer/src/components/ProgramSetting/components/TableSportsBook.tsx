import { useTranslation } from 'react-i18next'

import { Checkbox } from '@renderer/components/ui/checkbox'
import { InputNumber } from '@renderer/components/ui/input-number'

import { getThemeClass } from '@shared/common/constants'

const TableSportsBook = ({ listPlatform, setListPlatform }) => {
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
        <table className="w-full min-w-[400px]">
          <thead className=" sticky top-0 z-10">
            <tr className="border-b border-border-default">
              <th className="px-1 py-1.5 text-sm font-medium text-left min-w-[100px]">
                {t('sportsbook')}
              </th>
              <th className="px-1 py-1.5 text-sm font-medium text-left min-w-[60px]">
                {t('check')}
              </th>
              <th className="px-1 py-1.5 text-sm font-medium text-left min-w-[100px]">
                {t('from')}
              </th>
              <th className="px-1 py-1.5 text-sm font-medium text-left min-w-[100px]">{t('to')}</th>
            </tr>
          </thead>

          <tbody>
            {listPlatform.map((platformInfo, index) => {
              return (
                <tr key={index} className="border-b border-border-default">
                  <td className="px-1 py-2 text-sm font-medium whitespace-nowrap dark:text-white">
                    <div
                      className={`${getThemeClass('text')} flex items-center pl-2 font-semibold`}
                    >
                      {platformInfo.platform}
                    </div>
                  </td>
                  <td className="px-1 py-2 text-sm font-medium whitespace-nowrap dark:text-white">
                    <Checkbox
                      checked={Boolean(platformInfo.checkOdd)}
                      onCheckedChange={(checked) =>
                        updateData(platformInfo.platform, 'checkOdd', Number(checked))
                      }
                    />
                  </td>
                  <td className="px-1 py-2 text-sm whitespace-nowrap dark:text-white">
                    <InputNumber
                      min={-1}
                      max={1}
                      step={0.01}
                      value={Number(platformInfo.oddFrom)}
                      onChange={(value) =>
                        updateData(platformInfo.platform, 'oddFrom', Number(value))
                      }
                      className="min-w-[80px]"
                    />
                  </td>
                  <td className="px-1 py-2 text-sm  whitespace-nowrap dark:text-white">
                    <InputNumber
                      min={-1}
                      max={1}
                      step={0.01}
                      value={Number(platformInfo.oddTo)}
                      onChange={(value) =>
                        updateData(platformInfo.platform, 'oddTo', Number(value))
                      }
                      className="min-w-[80px]"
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

export default TableSportsBook
