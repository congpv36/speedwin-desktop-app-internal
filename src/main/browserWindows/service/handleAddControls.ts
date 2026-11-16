import { Account, Setting, SportsBook } from '@db/model'
import { SettingSchemaType } from '@db/schema/setting'
import { BrowserWindow } from 'electron'
import { v4 as uuidv4 } from 'uuid'

import { AccountType, SportsBookType } from '@shared/common/types'

export const handleAddControls = (
  mainWindow: BrowserWindow,
  activeSportsBook: string,
  platformName: string,
  platformURL: string,
  numberAccount: number
) => {
  const settings = Setting.findAll() as SettingSchemaType[]

  for (let i = 0; i < numberAccount; i++) {
    const listAccountSamePlatform = Account.findAll({
      platformName,
      statusDelete: 0
    }) as AccountType[]

    const newOrder =
      listAccountSamePlatform.length === 0
        ? 1
        : Math.max(...listAccountSamePlatform.map((acc) => acc.orderNumber ?? 0)) + 1

    Account.create({
      id: uuidv4(),

      loginID: null,
      password: null,
      limitMethod: 'TeamName',
      livePreGame: 0,
      limitType: 'TotalCount',
      totalAmount: '5000',
      totalCount: '2',
      proxyIP: null,
      proxyPort: null,
      proxyUsername: null,
      proxyPassword: null,
      proxyScope: 'None',
      typeCrawl: settings[0].gameType,
      checkBoxBet: 1,
      checkBoxRefresh: 1,
      checkBoxAutoLogin: 0,
      checkBoxLockURL: 0,
      currency: null,
      credit: '0',
      cashBalance: '0',
      outstanding: '0',
      givenCredit: '0',
      textLog: null,
      cookie: null,
      host: null,
      socketUrl: null,
      statusLogin: null,
      statusPair: 0,
      status: 'Login',
      statusDelete: 0,
      platformName,
      loginURL: platformURL,
      orderNumber: newOrder
    })
  }

  const listPlatformBySportsBook = SportsBook.findAll({
    name: activeSportsBook
  }) as SportsBookType[]
  const listAccount = Account.findAll({ statusDelete: 0 }) as AccountType[]

  const dataSportsBook = listPlatformBySportsBook.map((sportBook) => {
    const accounts = listAccount.filter((account) => account.platformName === sportBook.platform)
    return { ...sportBook, accounts }
  })
  mainWindow.webContents.send('DataSportsBook', dataSportsBook)
}
