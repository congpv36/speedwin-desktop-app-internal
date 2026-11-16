import {
  Account,
  AccountPair,
  AccountSwitch,
  AllowLeague,
  BlockLeague,
  LeaguePointRandomizer,
  PlatformPair,
  ScheduledLoginLogout,
  Setting,
  SettingLeagueFilter,
  SettingPerMatchLimit,
  SportsBook
} from '@db/model'
import { SettingSchemaType } from '@db/schema/setting'

import { AccountPairType } from '@shared/common/types'
import { TableLeagueFilterType } from '@shared/common/types'
import { DEFAULT_ACCOUNT_STATUS } from '@shared/main/constants'

export function handleCollectUserSettingOnApp() {
  const listAccount = Account.findAll()
  const listAccountDefault = listAccount.map((account) => ({
    ...account,
    ...DEFAULT_ACCOUNT_STATUS
  }))

  const listAccountSwitch = AccountSwitch.findAll()
  const listScheduledLoginLogout = ScheduledLoginLogout.findAll()
  const listPlatformPair = PlatformPair.findAll()
  const listSettingLeagueFilter = SettingLeagueFilter.findAll()
  const listSettingPerMatchLimit = SettingPerMatchLimit.findAll()
  const listSportsBook = SportsBook.findAll()
  const listLeaguePointRandomizer = LeaguePointRandomizer.findAll()

  const accountPair = AccountPair.findAll()
  const listAccountPair = accountPair?.length
    ? (accountPair.map((item) => {
        return {
          id: item.id,
          isValid: item.isValid,
          key: item.key,
          account1: item.account1 ? JSON.parse(String(item.account1)) : {},
          account2: item.account2 ? JSON.parse(String(item.account2)) : {}
        }
      }) as AccountPairType[])
    : []

  const dataSetting = Setting.findAll() as SettingSchemaType[]
  const dataSettingLeagueFilter = SettingLeagueFilter.findAll()
  const blockLeagues = BlockLeague.findAll() as TableLeagueFilterType[]
  const allowLeagues = AllowLeague.findAll() as TableLeagueFilterType[]

  const platforms = SportsBook.findAll()

  const valueRanges = platforms.map((item) => ({
    platform: item.platform,
    valueRange: item.valueRange ?? 0
  }))

  const bettingSetting = {
    isOther: dataSetting[0].isOther,
    isBetUnderSelected: dataSetting[0].isBetUnderSelected,
    isBetOverSelected: dataSetting[0].isBetOverSelected,
    isBetPutSelected: dataSetting[0].isBetPutSelected,
    isBetEatSelected: dataSetting[0].isBetEatSelected,
    valueRanges: valueRanges
  }

  const settingsBundle = {
    accounts: listAccountDefault,
    accountSwitch: listAccountSwitch,
    accountPairs: listAccountPair,

    platformPair: listPlatformPair,
    settingLeagueFilter: listSettingLeagueFilter,
    settingPerMatchLimit: listSettingPerMatchLimit,
    sportsBook: listSportsBook,

    bettingSettings: bettingSetting,
    settings: dataSetting,
    leagueFilters: dataSettingLeagueFilter,
    blockLeagues: blockLeagues,
    allowLeagues: allowLeagues,

    leaguePointRandomizer: listLeaguePointRandomizer,
    scheduledLoginLogout: listScheduledLoginLogout
  }

  return settingsBundle
}
