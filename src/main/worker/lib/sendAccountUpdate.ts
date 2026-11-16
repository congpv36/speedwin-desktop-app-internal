import { Account } from '@db/model'
import { BrowserWindow } from 'electron'

import { AccountType } from '@shared/common/types'

export function sendAccountUpdate(accountId: string, mainWindow: BrowserWindow) {
  const account = Account.findOne({ id: accountId, statusDelete: 0 }) as AccountType

  if (account && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('DataUpdateAccount', account)
  }
}
