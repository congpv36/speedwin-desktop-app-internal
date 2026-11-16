import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import clsx from 'clsx'

import ListEventBetList from '@renderer/components/BetList/ListEventBetList'
import ListEventFailedBetList from '@renderer/components/BetList/ListEventFailedBetList'
import { useSidebar } from '@renderer/context/SidebarContext'
import File from '@renderer/icons/file'

type BetListTab = 'default' | 'failed'

function BetList() {
  const { collapsed } = useSidebar()
  const { t } = useTranslation('layout')
  const [activeTab, setActiveTab] = useState<BetListTab>('default')

  return (
    <div className="h-[99%] flex flex-col">
      <div className="flex items-center gap-1 pl-[16px] h-[51px] border-t border-border-default">
        <File className={'size-4'} />
        <p className="text-sm font-medium ">{t('bet_list')}</p>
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
          {t('bet_list')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('failed')}
          className={clsx(
            'text-sm font-medium  flex items-center px-3 h-full leading-none border-transparent',
            activeTab === 'failed'
              ? 'text-text-default font-semibold border-current bg-border-default'
              : 'text-[#717680]'
          )}
        >
          {t('failed_bet_list')}
        </button>
      </div>

      <div className="flex-1 overflow-x-auto custom-scrollbar">
        <div
          className={clsx('h-full', collapsed ? 'w-[calc(100vw-88px)]' : 'w-[calc(100vw-182px)]')}
        >
          {activeTab === 'default' ? <ListEventBetList /> : <ListEventFailedBetList />}
        </div>
      </div>
    </div>
  )
}

export default BetList
