import { SportsBook } from '@db/model'
import { BrowserWindow } from 'electron'

import { SportsBookType } from '@shared/common/types'

import { handleDelayLogin } from '@/browserWindows/service/handleDelayLogin'

export const handleDelayLoginAll = (mainWindow: BrowserWindow, activeSportsBook: string) => {
  const listPlatformBySportsBook = SportsBook.findAll({
    name: activeSportsBook
  }) as SportsBookType[]

  for (const platformBySportsBook of listPlatformBySportsBook) {
    handleDelayLogin(mainWindow, platformBySportsBook.platform)
  }
}
