import { useTranslation } from 'react-i18next'
import { NavLink, Outlet } from 'react-router-dom'

import { SettingProvider } from '@renderer/context/SettingContext'
import Settings from '@renderer/icons/settings'

import { PROGRAM_SETTING_LIST } from '@shared/renderer/constants'

export default function ProgramSetting() {
  const { t } = useTranslation('layout')

  return (
    <SettingProvider>
      <div className="h-[calc(100vh-100px)] w-full">
        <div className="h-full flex flex-col">
          <div className="mb-[19px]">
            <div className="flex items-center gap-1 pl-[16px] h-[51px] border-t border-border-default">
              <Settings className={'size-4'} />
              <p className="text-sm font-medium ">{t('program_settings')}</p>
            </div>

            <div className=" flex items-center border border-border-default border-l-0 ">
              <div className="text-[#717680] flex  items-center overflow-hidden bg-white w-full">
                <div className="flex scrollbar-hide ">
                  {PROGRAM_SETTING_LIST.map(({ id, key }) => (
                    <NavLink
                      key={id}
                      to={id}
                      className={({ isActive }) => `
                      px-[8px] h-[36px]  text-sm flex justify-center items-center cursor-pointer shadow-2xl leading-none font-semibold flex-shrink-0
                      ${isActive ? 'bg-border-default text-text-default' : ' hover:bg-border-default/50 hover:text-text-default'}`}
                      style={{ minWidth: '106px' }}
                    >
                      {(t as (k: string) => string)(key)}
                    </NavLink>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="flex-1 px-[16px]">
            <Outlet />
          </div>
        </div>
      </div>
    </SettingProvider>
  )
}
