import { Account, PlatformUrl } from '@db/model'
import { BrowserWindow } from 'electron'

import { AccountType, PlatformUrlType } from '@shared/common/types'

import { handleGetDataSportsBook } from '@/browserWindows/service/handleGetDataSportsBook'

export function updateDataListAccount(
  dataAccountInfo: AccountType[],
  mainWindow: BrowserWindow,
  activeSportsBook: string
) {
  for (const account of dataAccountInfo) {
    const existing = Account.findById(account.id) as AccountType
    if (!existing) continue

    const shouldReset =
      existing.loginID !== account.loginID ||
      existing.password !== account.password ||
      existing.secret !== account.secret ||
      existing.loginURL !== account.loginURL ||
      existing.customIP !== account.customIP ||
      existing.proxyIP !== account.proxyIP ||
      existing.proxyPort !== account.proxyPort ||
      existing.proxyUsername !== account.proxyUsername ||
      existing.proxyPassword !== account.proxyPassword ||
      existing.proxyScope !== account.proxyScope

    const urls = PlatformUrl.findAll({ platformName: account.platformName }) as PlatformUrlType[]
    account.loginURL = normalizeUrl(account.loginURL)

    const isExist = urls.some((item) => item.url === account.loginURL)

    if (!isExist && urls.length > 0) {
      account.loginURL = urls[0].url
    }

    const baseUpdatePayload = {
      loginID: account.loginID,
      password: account.password,
      secret: account.secret,
      loginURL: account.loginURL,
      customIP: account.customIP,
      proxyIP: account.proxyIP,
      proxyPort: account.proxyPort,
      proxyUsername: account.proxyUsername,
      proxyPassword: account.proxyPassword,
      proxyScope: account.proxyScope
    }

    const resetPayload = {
      credit: '0',
      checkBoxAutoLogin: 0,
      textLog: null,
      statusLogin: null,
      status: 'Login',
      cookie: null,
      socketUrl: null,
      host: null
    }

    const updatePayload = shouldReset
      ? { ...baseUpdatePayload, ...resetPayload }
      : { ...baseUpdatePayload, orderNumber: account.orderNumber }

    const accountUpdate = Account.update({ id: account.id }, updatePayload)

    if (accountUpdate) {
      mainWindow.webContents.send('DataUpdateAccount', accountUpdate)
    }
  }

  const dataSportsBook = handleGetDataSportsBook(activeSportsBook)
  mainWindow.webContents.send('DataSportsBook', dataSportsBook)
}

const normalizeUrl = (url: string) => {
  return url.endsWith('/') ? url : `${url}/`
}
