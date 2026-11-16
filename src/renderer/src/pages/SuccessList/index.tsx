import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import clsx from 'clsx'

import ListEventSuccessList from '@renderer/components/SuccessList/ListEventSuccessList'
import { useSidebar } from '@renderer/context/SidebarContext'
import LineChartUp from '@renderer/icons/line-chart-up'

type SuccessListTab = 'default' | 'showOdds'

function SuccessList() {
  const { collapsed } = useSidebar()
  const { t } = useTranslation('layout')
  const [activeTab, setActiveTab] = useState<SuccessListTab>('default')

  return (
    <div className="h-[99%] flex flex-col">
      <div className="flex items-center gap-1 pl-[16px] h-[51px] border-t border-border-default">
        <LineChartUp className={'size-4'} />
        <p className="text-sm font-medium ">{t('success_list')}</p>
      </div>

      <div className="flex items-center gap-1 h-[37px] border-t border-border-default bg-white">
        <button
          type="button"
          onClick={() => setActiveTab('default')}
          className={clsx(
            'text-sm font-medium  flex items-center px-3  h-full leading-none border-transparent',
            activeTab === 'default'
              ? 'text-text-default font-semibold border-current bg-border-default'
              : 'text-[#717680]'
          )}
        >
          {t('account_pair')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('showOdds')}
          className={clsx(
            'text-sm font-medium  flex items-center px-3 h-full leading-none border-transparent',
            activeTab === 'showOdds'
              ? 'text-text-default font-semibold border-current bg-border-default'
              : 'text-[#717680]'
          )}
        >
          {t('show_odds')}
        </button>
      </div>

      <div className="flex-1 overflow-x-auto custom-scrollbar">
        <div
          className={clsx('h-full', collapsed ? 'w-[calc(100vw-88px)]' : 'w-[calc(100vw-182px)]')}
        >
          <ListEventSuccessList isShowOdd={activeTab === 'showOdds'} />
        </div>
      </div>
    </div>
  )
}

export default SuccessList
