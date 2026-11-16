import { useTranslation } from 'react-i18next'

import AccountList from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList'
import AccountListSwitch from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch'
import AccountSwitchingIntervalSetting from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountSwitchingIntervalSetting'
import AccountSwitchingIsOnOff from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountSwitchingIsOnOff'
import AccountSwitchingTypeSetting from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountSwitchingTypeSetting'
import DelayLoginSetting from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/DelayLoginSetting'
import HighlightAccount from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/HighlightAccount'
import ProxySetting from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/ProxySetting'
import VIPAccountCheckerSetting from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/VIPAccountCheckerSetting'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@renderer/components/ui/dropdown-menu'
import ChevronDown from '@renderer/icons/chevron-down'

import { DataPlatformType } from '@shared/common/types'

import ShowOdd from './ShowOdd'

export default function QuickActionsPlatform({ sportsBook }: { sportsBook: DataPlatformType }) {
  const { t } = useTranslation('main')

  const handleLoginAll_Platform = () => {
    window.electron.ipcRenderer.send('LoginAll_Platform', sportsBook.platform)
  }

  const handleLogoutAll_Platform = () => {
    window.electron.ipcRenderer.send('LogoutAll_Platform', sportsBook.platform)
  }

  const handleDelayeLoginAll_Platform = () => {
    window.electron.ipcRenderer.send('DelayLoginAll_Platform', sportsBook.platform)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={`hover:border-brand-color w-[130px] h-[35px] text-sm rounded-[8px] border border-border-default hover:opacity-90 bg-white`}
      >
        <div className="flex items-center justify-center gap-[4px]">
          <p>{t('quick_actions')}</p>
          <ChevronDown className="size-2.5 w-4" />
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="ml-[120px] w-[270px] border border-border-default text-text-default rounded-lg p-[2px] ">
        <DropdownMenuItem
          className="font-semibold focus:font-bold cursor-pointer focus:bg-hover-default px-[16px] py-[4px] rounded-[4px] text-brand-color focus:text-brand-color"
          onClick={handleLoginAll_Platform}
        >
          {t('login_all')}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="font-semibold focus:font-bold cursor-pointer focus:bg-hover-default px-[16px] py-[4px] rounded-[4px] text-red-color focus:text-red-color"
          onClick={handleLogoutAll_Platform}
        >
          {t('logout_all')}
        </DropdownMenuItem>
        <DropdownMenuSeparator className="my-[2px] bg-border-default" />

        <DropdownMenuItem
          className="focus:font-semibold cursor-pointer  focus:bg-hover-default px-[16px] py-[4px] rounded-[4px]"
          onClick={handleDelayeLoginAll_Platform}
        >
          {t('delayed_login_all')}
        </DropdownMenuItem>

        <DelayLoginSetting sportsBook={sportsBook} />
        <DropdownMenuSeparator className="my-[2px] bg-border-default" />

        <AccountList sportsBook={sportsBook} />
        <VIPAccountCheckerSetting sportsBook={sportsBook} />

        <DropdownMenuSeparator className="my-[2px] bg-border-default" />

        <AccountListSwitch sportsBook={sportsBook} />
        <AccountSwitchingIntervalSetting sportsBook={sportsBook} />
        <AccountSwitchingTypeSetting sportsBook={sportsBook} />
        <AccountSwitchingIsOnOff sportsBook={sportsBook} />
        <HighlightAccount sportsBook={sportsBook} />

        <DropdownMenuSeparator className="my-[2px] bg-border-default" />

        <ProxySetting sportsBook={sportsBook} />
        <ShowOdd sportsBook={sportsBook} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
