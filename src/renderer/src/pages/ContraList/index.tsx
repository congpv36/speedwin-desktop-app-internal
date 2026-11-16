import { useTranslation } from 'react-i18next'
import clsx from 'clsx'

import ListEventContraList from '@renderer/components/ContraList/ListEventContraList'
import { useSidebar } from '@renderer/context/SidebarContext'
import SwitchHorizontal from '@renderer/icons/switch-horizontal'

function ContraList() {
  const { collapsed } = useSidebar()
  const { t } = useTranslation('layout')

  return (
    <div className="h-[99%] flex flex-col">
      <div className="flex items-center gap-1 pl-[16px] h-[51px] border-t border-border-default">
        <SwitchHorizontal className={'size-4'} />
        <p className="text-sm font-medium ">{t('contra_list')}</p>
      </div>

      <div className="flex-1 overflow-x-auto custom-scrollbar">
        <div
          className={clsx('h-full', collapsed ? 'w-[calc(100vw-88px)]' : 'w-[calc(100vw-182px)]')}
        >
          <ListEventContraList />
        </div>
      </div>
    </div>
  )
}

export default ContraList
