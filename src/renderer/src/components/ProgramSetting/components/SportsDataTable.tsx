import React from 'react'
import { useTranslation } from 'react-i18next'
import { DownloadCloudIcon } from 'lucide-react'

import { Button } from '@renderer/components/ui/button'
import { Checkbox } from '@renderer/components/ui/checkbox'
import { handleSaveReportPerMatchLimit } from '@renderer/lib/handleSaveReportPerMatchLimit'

import { getThemeClass } from '@shared/common/constants'

interface GameData {
  id: number
  sport: string
  coverage: string
  gameStatus: 'Upcoming' | 'In Progress' | 'Finished'
  redCard: string
  score: string
  league: string
  home: string
  away: string
  bet: 'Win' | 'Draw' | 'Lose'
  HDP: string
  amount: string
}

interface SportsDataTableProps {
  title: string
  total: number
  showScroll?: boolean
  showSaveReport?: boolean
  data: GameData[]
  enableHorizontalScroll?: boolean
  maxHeight?: string
}

const SportsDataTable: React.FC<SportsDataTableProps> = ({
  title,
  total,
  showScroll = true,
  showSaveReport = true,
  data = [],
  enableHorizontalScroll = true,
  maxHeight = 'max-h-96'
}) => {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')

  const statusLabels: Record<string, string> = {
    Upcoming: t('upcoming'),
    'In Progress': t('in_progress'),
    Finished: t('finished')
  }

  const getStatusBadge = (status: string) => {
    const statusStyles = {
      Upcoming: 'bg-[#102A56] text-[#84CAFF]',
      'In Progress': 'bg-[#4E1D09] text-[#FEC84B]',
      Finished: 'bg-[#085D3A] text-[#75E0A7]'
    }

    return (
      <span
        className={`px-2 py-1 rounded-xl text-sm font-medium ${statusStyles[status] || 'bg-gray-600 '}`}
      >
        {statusLabels[status] ?? status}
      </span>
    )
  }

  const getBetColor = (bet: string) => {
    switch (bet) {
      case 'Over':
        return 'text-green-400'
      case 'Under':
        return 'text-red-400'
      case 'Draw':
        return 'text-gray-400'
      default:
        return ''
    }
  }

  const handleSaveReport = () => {
    handleSaveReportPerMatchLimit(data)
  }

  return (
    <div className=" border rounded-t-lg border-border-default w-full flex flex-col">
      {/* Header */}
      <div className="  px-4 py-3  rounded-t-lg border-b border-border-default flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="text-sm">
            <span className="font-semibold">{t('match_data')}__ </span>
            <span className={`whitespace-nowrap ${getThemeClass('text')} font-bold`}>{title}</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            {showScroll && (
              <span className="flex items-center gap-1">
                <Checkbox />
                {tc('scroll')}
              </span>
            )}
            {showSaveReport && (
              <Button onClick={handleSaveReport}>
                <div className="flex items-center justify-center py-[10px]">
                  <DownloadCloudIcon />
                  <p className="font-semibold text-sm ml-1">{tc('save_report')} </p>
                </div>
              </Button>
            )}
            <span>
              {tc('total')}: {total}
            </span>
          </div>
        </div>
      </div>

      <div className={`${maxHeight} w-full flex-grow  flex flex-col`}>
        <div
          className={`flex-1  rounded-b-lg ${enableHorizontalScroll ? 'overflow-x-auto' : 'overflow-x-hidden'} overflow-y-auto`}
        >
          <table className="min-w-full table-auto whitespace-nowrap">
            <thead className=" border-b border-border-default sticky top-0 z-10">
              <tr>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[80px]">
                  {t('sport')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[96px]">
                  {t('coverage')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[128px]">
                  {t('game_status')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[96px]">
                  {t('red_card')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[80px]">
                  {t('score')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[128px]">
                  {t('league')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[144px]">
                  {t('home')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[144px]">
                  {t('away')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[80px]">
                  {t('bet')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[96px]">
                  {t('hdp')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[96px]">
                  {t('amount')}
                </th>
                <th className="px-3 py-2 text-left text-sm font-medium  tracking-wider w-[96px]">
                  {tc('success')}
                </th>
              </tr>
            </thead>
            <tbody className=" divide-y divide-[#22262F]">
              {Array.isArray(data) && data.length > 0 ? (
                data.map((row) => (
                  <tr key={row.id} className="hover:bg-[#13161B] transition-colors h-[72px]">
                    <td className="px-3 py-2 text-sm  truncate">{row?.sport}</td>
                    <td className="px-3 py-2 text-sm  truncate">{row?.coverage}</td>
                    <td className="px-3 py-2 text-sm">{getStatusBadge(row?.gameStatus)}</td>
                    <td
                      className={`px-3 py-2 text-sm truncate ${
                        row?.redCard?.includes('Yes') ? 'text-red-400' : ''
                      }`}
                    >
                      {row?.redCard ? tc('yes') : tc('no')}
                    </td>
                    <td className="px-3 py-2 text-sm  truncate">
                      {row?.score ? row.score : '0 - 0'}
                    </td>
                    <td
                      className={'px-3 py-2 text-sm truncate ' + getThemeClass('text')}
                      title={row?.league}
                    >
                      {row?.league}
                    </td>
                    <td
                      className={'px-3 py-2 text-sm truncate ' + getThemeClass('text')}
                      title={row?.home}
                    >
                      {row?.home}
                    </td>
                    <td className="px-3 py-2 text-sm  truncate text-red-500" title={row?.away}>
                      {row?.away}
                    </td>
                    <td className={`px-3 py-2 text-sm truncate ${getBetColor(row?.bet)}`}>
                      {row?.bet}
                    </td>
                    <td className="px-3 py-2 text-sm  truncate">{row?.HDP}</td>
                    <td className="px-3 py-2 text-sm  truncate">{row?.amount}</td>
                    <td className="px-3 py-2 text-sm truncate text-green-400">{tc('success')}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={12} className="px-3 py-4 text-sm  text-center">
                    {t('no_data_available')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default SportsDataTable
export type { GameData, SportsDataTableProps }
