import { Account } from '@db/model'
import { BrowserWindow } from 'electron'

import { AccountType, SportsBook } from '@shared/common/types'
import { STATUS_ACCOUNT } from '@shared/main/constants'
import { QueueHandler } from '@shared/main/types'

import createWorkerScheduledLogin from './workerScheduledLogin?nodeWorker'
import createWorkerScheduledLogout from './workerScheduledLogout?nodeWorker'

import { handleLogoutAccount } from '@/browserWindows/service/handleLoginLogoutAccount'
import { createPlatformHandler } from '@/worker/lib/createPlatformHandler'
import { sendAccountUpdate } from '@/worker/lib/sendAccountUpdate'
import { PLATFORM_CONFIG, WORKER_MAP } from '@/worker/platform/platform.config'
import { startWorker } from '@/worker/workerCrawl.manager'

let platformHandlers: Record<string, QueueHandler> | null = null

function getPlatformHandlers(): Record<string, QueueHandler> {
  if (!platformHandlers) {
    const handlers: Record<string, QueueHandler> = {}
    Object.entries(PLATFORM_CONFIG).forEach(([platformKey, { login, crawl }]) => {
      handlers[platformKey] = createPlatformHandler({
        platformKey,
        createWorkerLogin: login,
        createWorkerCrawl: crawl,
        startWorker,
        getHandler: () => handlers
      })
    })
    platformHandlers = handlers
  }

  return platformHandlers
}

export function enqueueWorker(account: AccountType, mainWindow: BrowserWindow) {
  const handler = getPlatformHandlers()[account.platformName]
  if (!handler) return

  handler.queue.push(account)
  !handler.isProcessing && handler.processor(mainWindow)
}

export function checkQueue(account: AccountType) {
  const handler = getPlatformHandlers()[account.platformName]
  handler.queue = handler.queue.filter((item: AccountType) => item.id !== account.id)
}

export function checkQueuePlatform(namePlatform: string) {
  const handler = getPlatformHandlers()[namePlatform]
  handler.queue = []
}

export function createWorkerScheduledLoginSetting(mainWindow: BrowserWindow) {
  const workerScheduledLogin = createWorkerScheduledLogin({ workerData: 'worker' })

  workerScheduledLogin.on('message', async (listAccount: AccountType[]) => {
    for (const account of listAccount) {
      Account.update(
        {
          id: account.id
        },
        { status: STATUS_ACCOUNT.IN_PROGRESS, textLog: 'Waiting for login...' }
      )
      sendAccountUpdate(account.id, mainWindow)

      enqueueWorker(account, mainWindow)
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  })

  workerScheduledLogin.on('exit', (code) => {
    console.log('Exit workerScheduledLogin...', code)
  })

  workerScheduledLogin.on('error', (error) => {
    console.error('workerScheduledLogin error:', error)
  })
}

export function createWorkerScheduledLogoutSetting(mainWindow: BrowserWindow) {
  const workerScheduledLogout = createWorkerScheduledLogout({ workerData: 'worker' })

  workerScheduledLogout.on('message', async (listAccount: AccountType[]) => {
    for (const account of listAccount) {
      handleLogoutAccount(account, mainWindow)
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  })

  workerScheduledLogout.on('exit', (code) => {
    console.log('Exit workerScheduledLogout...', code)
  })

  workerScheduledLogout.on('error', (error) => {
    console.error('workerScheduledLogout error:', error)
  })
}

export function enqueueWorkerSwitchAccount(
  platformName: string,
  mainWindow: BrowserWindow,
  data: SportsBook,
  isOn: boolean
) {
  const workerFn = WORKER_MAP[platformName]
  if (workerFn) {
    workerFn(platformName, mainWindow, data, isOn)
  } else {
    console.warn(`No worker found for platform: ${platformName}`)
  }
}
