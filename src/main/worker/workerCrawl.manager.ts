import { Worker } from 'worker_threads'

import { Account, ContraList, FailedBetList, SuccessList, WaitingList } from '@db/model'
import { BrowserWindow } from 'electron'

import { AccountType } from '@shared/common/types'

import { handleCrawlDone } from './lib/handleCrawlDone'
import { openSiteInBrowser } from './lib/openSiteInBrowser'
import { systemLogToFile } from './lib/systemLogToFile'
import createWorkerCrawlViva88 from './platform/Viva88/workerCrawl?nodeWorker'
import createWorkerHandleDataViva88 from './platform/Viva88/workerHandleData?nodeWorker'
import createWorkerAutoLogin from './workerAutoLogin?nodeWorker'
import createWorkerPlaceBet from './workerPlaceBet?nodeWorker'

import { enqueueWorker } from '@/worker'
import { handleAccountLoggedAgain } from '@/worker/lib/handleAccountLoggedAgain'
import handleBetList from '@/worker/lib/handleBetList'
import handleContraList from '@/worker/lib/handleContraList'
import handleFailedBetList from '@/worker/lib/handleFailedBetList'
import handleSuccessList from '@/worker/lib/handleSuccessList'
import { sendAccountUpdate } from '@/worker/lib/sendAccountUpdate'
import { sendCount } from '@/worker/lib/sendCount'
import { sendPlatformUpdate } from '@/worker/lib/sendPlatformUpdate'

const crawlWorkers = new Map<string, Worker>()
const otpWaitingLoginWorkers = new Map<string, Worker>()
const rateLimitWaitingLoginWorkers = new Map<string, Worker>()

let workerHandleDataViva88: Worker | null = null
let workerAutoLogin: Worker | null = null
let workerPlaceBet: Worker | null = null

export function submitOtpToLoginWorker(accountId: string, otp: string) {
  otpWaitingLoginWorkers.get(accountId)?.postMessage({ type: 'SubmitOtp', otp })
}

export function cancelOtpForLoginWorker(accountId: string) {
  otpWaitingLoginWorkers.get(accountId)?.postMessage({ type: 'CancelOtp' })
}

export function cancelRateLimitForLoginWorker(accountId: string) {
  rateLimitWaitingLoginWorkers.get(accountId)?.postMessage({ type: 'CancelRateLimit' })
}

export async function startWorker(
  account: AccountType,
  mainWindow: BrowserWindow,
  platformHandlers
) {
  const handler = platformHandlers[account.platformName]
  if (!handler) return

  // Login worker
  const loginWorker = handler.createWorkerLogin({ workerData: 'worker' })
  loginWorker.postMessage({ account })
  attachLoginWorkerEvents(loginWorker, account, mainWindow, platformHandlers)

  // Crawl worker (1 worker / platform)
  startCrawlWorker(account.platformName, handler, mainWindow)

  initAutoLoginWorker(mainWindow)
  initPlaceBetWorker(mainWindow)
}

function attachLoginWorkerEvents(
  worker: Worker,
  account: AccountType,
  mainWindow: BrowserWindow,
  platformHandlers
) {
  worker.on('message', async ({ type, data }) => {
    switch (type) {
      case 'TooManyRequests': {
        sendAccountUpdate(account.id, mainWindow)
        setTimeout(() => startWorker(account, mainWindow, platformHandlers), 8000)
        break
      }

      case 'DataUpdateAccount':
        sendAccountUpdate(account.id, mainWindow)
        break

      case 'LoginSuccess':
        handleLoginSuccess(account, data, mainWindow)
        break

      case 'RequireOtp':
        otpWaitingLoginWorkers.set(account.id, worker)
        mainWindow.webContents.send('Ps3838RequireOtp', {
          accountId: account.id,
          loginID: account.loginID,
          platformName: account.platformName,
          autoOtpFailed: Boolean(data?.autoOtpFailed)
        })
        break

      case 'OtpInvalid':
        mainWindow.webContents.send('Ps3838OtpInvalid', { accountId: data.accountId })
        break

      case 'OtpVerified':
        otpWaitingLoginWorkers.delete(account.id)
        mainWindow.webContents.send('Ps3838OtpVerified', { accountId: data.accountId })
        break

      case 'AccountLocked':
        otpWaitingLoginWorkers.delete(account.id)
        mainWindow.webContents.send('Ps3838AccountLocked', {
          accountId: data.accountId,
          loginID: data.loginID,
          platformName: data.platformName,
          failedAttempts: data.failedAttempts
        })
        break

      case 'AccountDisabled':
        otpWaitingLoginWorkers.delete(account.id)
        mainWindow.webContents.send('Ps3838AccountDisabled', {
          accountId: data.accountId,
          loginID: data.loginID,
          platformName: data.platformName
        })
        break

      case 'LoginNameExpired':
        otpWaitingLoginWorkers.delete(account.id)
        mainWindow.webContents.send('Ps3838LoginNameExpired', {
          accountId: data.accountId,
          loginID: data.loginID,
          platformName: data.platformName
        })
        break

      case 'RateLimited':
        rateLimitWaitingLoginWorkers.set(account.id, worker)
        mainWindow.webContents.send('Ps3838RateLimited', {
          accountId: data.accountId,
          loginID: data.loginID,
          platformName: data.platformName,
          retryAfterSec: data.retryAfterSec
        })
        break

      case 'RateLimitCleared':
        rateLimitWaitingLoginWorkers.delete(account.id)
        mainWindow.webContents.send('Ps3838RateLimitCleared', { accountId: data.accountId })
        break

      case 'RequireSiteBrowser':
        openSiteInBrowser(data)
          .then((result) => worker.postMessage({ type: 'SubmitSiteBrowser', result }))
          .catch((error) =>
            worker.postMessage({
              type: 'SubmitSiteBrowser',
              error: error instanceof Error ? error.message : String(error)
            })
          )
        break
    }
  })

  worker.on('exit', (code) => {
    if (code !== 0) {
      console.error(`Login worker exit with code ${code}`)
    }

    otpWaitingLoginWorkers.delete(account.id)
    rateLimitWaitingLoginWorkers.delete(account.id)

    const handler = platformHandlers[account.platformName]
    handler.isProcessing = false
    handler.processor(mainWindow)

    console.log(`Worker Login Exit: [${account.loginID}]`)
  })

  worker.on('error', console.error)
}

function handleLoginSuccess(account: AccountType, data, mainWindow: BrowserWindow) {
  console.log(`LoginSuccess to Create Crawl Viva88: [${account.loginID}]`)

  const crawlWorker = createWorkerCrawlViva88({ workerData: 'worker' })
  crawlWorker.postMessage(data)

  crawlWorker.on('message', ({ type, data, platformName }) => {
    switch (type) {
      case 'DataUpdateAccount':
        sendAccountUpdate(account.id, mainWindow)
        break

      case 'CrawlDone':
        handleCrawlDone(platformName, mainWindow)
        break

      case 'DataViva88':
        if (!workerHandleDataViva88) {
          workerHandleDataViva88 = createWorkerHandleDataViva88({ workerData: 'worker' })
        }
        workerHandleDataViva88.postMessage({ data })
        break

      case 'LoggedAgain':
        handleAccountLoggedAgain(account.id)
        sendAccountUpdate(account.id, mainWindow)
        enqueueWorker(data, mainWindow)
        break
    }
  })

  crawlWorker.on('exit', () => console.log(`Worker Crawl Viva88 Exit: [${account.loginID}]`))
}

function startCrawlWorker(platformName: string, handler, mainWindow: BrowserWindow) {
  if (crawlWorkers.has(platformName)) return

  const worker = handler.createWorkerCrawl({ workerData: 'worker' })
  crawlWorkers.set(platformName, worker)

  worker.postMessage('Start')
  attachCrawlWorkerEvents(worker, platformName, mainWindow)
}

function attachCrawlWorkerEvents(worker: Worker, platformName: string, mainWindow: BrowserWindow) {
  worker.on('message', async ({ type, idAccount, platformName: platform }) => {
    switch (type) {
      case `LogHandleData${platformName}`:
        await sendPlatformUpdate(platformName, mainWindow)
        break

      case 'DataUpdateAccount':
        sendAccountUpdate(idAccount, mainWindow)
        break

      case 'CrawlDone':
        handleCrawlDone(platform, mainWindow)
        break

      case 'LoggedAgain':
        safeHandleAccountLoggedAgain(idAccount)
        sendAccountUpdate(idAccount, mainWindow)
        enqueueWorker(Account.findById(idAccount), mainWindow)
        break
    }
  })

  worker.on('exit', () => {
    console.log(`Worker Crawl ${platformName} Exit`)
    crawlWorkers.delete(platformName)
  })

  worker.on('error', console.error)
}

function safeHandleAccountLoggedAgain(idAccount: string) {
  try {
    handleAccountLoggedAgain(idAccount)
  } catch (error) {
    console.error('handleAccountLoggedAgain error:', error)
    systemLogToFile(`handleAccountLoggedAgain: ${(error as Error).message}`, 'Error')
  }
}

function initAutoLoginWorker(mainWindow: BrowserWindow) {
  if (workerAutoLogin) return

  workerAutoLogin = createWorkerAutoLogin({ workerData: 'worker' })

  workerAutoLogin.on('message', async (accounts: AccountType[]) => {
    for (const acc of accounts) {
      Account.update(
        { id: acc.id },
        {
          status: 'In-Progress',
          textLog: 'Waiting for login...'
        }
      )

      sendAccountUpdate(acc.id, mainWindow)
      enqueueWorker(acc, mainWindow)
    }
  })

  workerAutoLogin.on('exit', (code) => console.log('Exit WorkerAutoLogin...', code))

  workerAutoLogin.on('error', console.error)
}

function initPlaceBetWorker(mainWindow: BrowserWindow) {
  if (workerPlaceBet) return

  workerPlaceBet = createWorkerPlaceBet({ workerData: 'worker' })
  workerPlaceBet.postMessage('Start')

  workerPlaceBet.on('message', async ({ type, recordDB }) => {
    if (mainWindow.isDestroyed()) return

    switch (type) {
      case 'WaitingListDone':
        await sendCount('TotalWaitingList', WaitingList, mainWindow)
        break

      case 'ContraList':
        await sendCount('TotalContraList', ContraList, mainWindow)
        await handleContraList(recordDB, mainWindow)
        break

      case 'SuccessList':
        await sendCount('TotalSuccessList', SuccessList, mainWindow)
        await handleSuccessList(recordDB, mainWindow)
        break

      case 'FailedBetList':
        await sendCount('TotalFailedBetList', FailedBetList, mainWindow)
        await handleFailedBetList(recordDB, mainWindow)
        return
    }

    await handleBetList(recordDB, mainWindow)
  })

  workerPlaceBet.on('exit', (code) => console.log('Exit workerPlaceBet...', code))

  workerPlaceBet.on('error', console.error)
}
