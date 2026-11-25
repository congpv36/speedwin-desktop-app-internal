/* eslint-disable no-constant-condition */
import { setTimeout } from 'timers/promises'
import { parentPort } from 'worker_threads'

import { Account, clearTable, createModel, RecordData, Setting } from '@db/model'
import dataCrawlByPlatformSchema from '@db/schema/dataCrawlByPlatform'
import { SettingSchemaType } from '@db/schema/setting'
import { HttpsProxyAgent } from 'https-proxy-agent'

import { GAME_TYPES, MARKET_TYPES } from '@shared/common/constants'
import { AccountType } from '@shared/common/types'
import { OPTIONS_PROXY, STATUS_ACCOUNT, STATUS_LOGIN } from '@shared/main/constants'

import { accountLogToFile } from '@/worker/lib/accountLogToFile'
import { isAccountActive } from '@/worker/lib/checkAccount'
import { checkGameType } from '@/worker/lib/checkGameType'
import { logAndNotify } from '@/worker/lib/exitAccountWithLog'
import {
  getLeagueFilterBlockMessage,
  isCrawlCycleCancelled,
  startCrawlCycle,
  watchLeagueFilterChange
} from '@/worker/lib/filterRecordsByMarket'
import { isProxyConfigValid } from '@/worker/lib/isProxyConfigValid'
import { systemLogToFile } from '@/worker/lib/systemLogToFile'
import { PLATFORM } from '@/worker/platform/platform.config'
import { KEY_UX_MATCH_ODDS, PARAM_UX_MATCH } from '@/worker/platform/Wbet/common/constants'
import {
  buildBodyBalance,
  buildBodyMarket,
  buildBodyMatch,
  buildPlatformUrl_WBet,
  fetchJsonWithDecompress,
  handleDataOdds_HDP,
  handleDataOdds_OU
} from '@/worker/platform/Wbet/helper'

let gameType: string | null = null

const port = parentPort
if (!port) throw new Error('IllegalState')

watchLeagueFilterChange(() => {
  clearTable(PLATFORM.WBET)
  port.postMessage({ type: 'CrawlDone', platformName: PLATFORM.WBET })
})

port.on('message', async (action: string) => {
  if (action === 'Start') {
    try {
      await handleCrawlData()
    } catch (error) {
      await systemLogToFile(`Error Handle Crawl Data Wbet: ${JSON.stringify(error)}`, 'Error')
    }
  }
})

const findActiveAccount = (id: string) =>
  Account.findOne({
    id,
    status: STATUS_ACCOUNT.LOGOUT,
    statusLogin: STATUS_LOGIN.SUCCESS,
    statusDelete: 0
  }) as AccountType

const isCrawlActive = (account: AccountType) =>
  isAccountActive(account.id) && checkGameType(account.platformName, gameType as string)

const updateAccountAndNotify = (
  id: string,
  fields: RecordData,
  messageType: string = 'DataUpdateAccount'
) =>
  isAccountActive(id) &&
  Account.update({ id }, fields) &&
  port.postMessage({ type: messageType, idAccount: id })

const exitAccountWithLog = (id: string, textLog: string) =>
  updateAccountAndNotify(id, { status: STATUS_ACCOUNT.EXIT, textLog })

const broadcastAccountLog = (textLog: string) => {
  Account.updateMany(
    {
      status: STATUS_ACCOUNT.LOGOUT,
      statusLogin: STATUS_LOGIN.SUCCESS,
      platformName: PLATFORM.WBET,
      statusDelete: 0
    },
    { textLog }
  )
  port.postMessage({ type: 'LogHandleDataWBet' })
}

const handleCrawlData = async () => {
  while (true) {
    const listAccount = Account.findAll({
      platformName: PLATFORM.WBET,
      status: STATUS_ACCOUNT.LOGOUT,
      statusLogin: STATUS_LOGIN.SUCCESS,
      statusDelete: 0
    }) as AccountType[]

    if (!listAccount.length) {
      await setTimeout(1000)
      continue
    }

    for (const account of listAccount) {
      startCrawlCycle()
      await fnCrawlData(account)
      if (!isCrawlCycleCancelled()) await setTimeout(5000)
    }
  }
}

const fnCrawlData = async (account: AccountType) => {
  const settings = Setting.findAll() as SettingSchemaType[]
  if (!settings.length) return

  gameType = settings[0].gameType
  if (!gameType || gameType === GAME_TYPES.NONE) return

  const accountRefresh = findActiveAccount(account.id)
  if (!accountRefresh) return

  if (accountRefresh.typeCrawl !== gameType) {
    await accountLogToFile(
      account.platformName,
      account.loginID,
      `GameType changed, refresh to sync.`,
      'Program'
    )

    exitAccountWithLog(account.id, 'GameType changed, check box refresh to sync.')

    return
  }

  const { status, data } = isProxyConfigValid(account)
  const { newIpAddress, newPort, newUsername, newPassword } = data

  const proxyUrl =
    status && account.proxyScope !== OPTIONS_PROXY.NONE
      ? `http://${newUsername}:${newPassword}@${newIpAddress}:${newPort}`
      : undefined

  const proxyAgent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined

  try {
    const dataBalance = await fetchJsonWithDecompress(
      buildPlatformUrl_WBet(account, 'BALANCE'),
      account,
      {
        method: 'POST',
        body: JSON.stringify(buildBodyBalance(account)),
        ...(proxyAgent && { agent: proxyAgent })
      }
    )

    if (!dataBalance || dataBalance.status == -500) {
      throw new Error(`Error fetching balance: ${dataBalance.statusdesc || 'Unknown error'}`)
    }

    updateAccountAndNotify(account.id, {
      credit: String(dataBalance.balance) || 0,
      cashBalance: String(dataBalance.account_balance) || 0,
      outstanding: String(dataBalance.outstanding_balance) || 0,
      givenCredit:
        String(Math.round(dataBalance.balance + Math.abs(dataBalance.account_balance))) || 0,
      currency: 'USD'
    })

    const leagueFilterBlockMessage = getLeagueFilterBlockMessage([
      MARKET_TYPES.MAIN,
      MARKET_TYPES.BOOKING
    ])
    if (leagueFilterBlockMessage) {
      await logAndNotify(port, account, leagueFilterBlockMessage)
      clearTable(PLATFORM.WBET)
      port.postMessage({ type: 'CrawlDone', platformName: PLATFORM.WBET })
      return
    }

    const dataMarket = await fetchJsonWithDecompress(
      buildPlatformUrl_WBet(account, 'UX_MARKET'),
      account,
      {
        method: 'POST',
        body: JSON.stringify(buildBodyMarket(gameType, account)),
        ...(proxyAgent && { agent: proxyAgent })
      }
    )

    await handleData({ dataMarket, account, proxyAgent })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('Error Crawl Data WBet:', message)

    await accountLogToFile(
      account.platformName,
      account.loginID,
      `Error Crawl Data WBet: ${message}`,
      'Program'
    )

    isAccountActive(account.id) &&
      port.postMessage({
        type: 'LoggedAgain',
        idAccount: account.id
      })
  }
}

const handleData = async ({ dataMarket, account, proxyAgent }) => {
  clearTable(PLATFORM.WBET)
  if (!gameType || gameType === GAME_TYPES.NONE) return
  const WBet = createModel(PLATFORM.WBET, dataCrawlByPlatformSchema)

  await accountLogToFile(
    account.platformName,
    account.loginID,
    `Get Soccer ${gameType}...`,
    'Program'
  )

  if (isAccountActive(account.id)) {
    broadcastAccountLog(`Get Soccer ${gameType}...`)
  } else return

  const leagues = dataMarket.data[0]
  const matchs = dataMarket.data[1]

  if (leagues.length === 0 || matchs.length === 0) {
    await accountLogToFile(
      account.platformName,
      account.loginID,
      `Soccer ${gameType}: No data.`,
      'Program'
    )
    if (isAccountActive(account.id)) {
      broadcastAccountLog(`Soccer ${gameType}: No data.`)
    }

    port.postMessage({
      type: 'CrawlDone',
      platformName: PLATFORM.WBET
    })
    return
  }

  const eventsLength = matchs.length
  const timeStart = new Date().getTime()

  const payload = buildBodyMatch(gameType, account, matchs)
  try {
    const res_UX_MATCH = await fetchJsonWithDecompress(
      `${buildPlatformUrl_WBet(account, 'UX_MATCH')}?match=${PARAM_UX_MATCH[gameType]}`,
      account,
      {
        method: 'POST',
        body: JSON.stringify(payload),
        ...(proxyAgent && { agent: proxyAgent })
      }
    )
    const data = res_UX_MATCH.data

    const dataOdds = data[0][Object.keys(data[0])[0]]
    if (!dataOdds) {
      await accountLogToFile(
        account.platformName,
        account.loginID,
        `Not data ${gameType}...`,
        'Program'
      )

      if (isAccountActive(account.id)) {
        broadcastAccountLog(`Not data ${gameType}...`)
      } else return

      return
    }

    if (!isCrawlActive(account)) return

    if (isCrawlCycleCancelled()) return

    const dataOdds_HDP = dataOdds[KEY_UX_MATCH_ODDS.HDP]
    const dataOdds_OU = dataOdds[KEY_UX_MATCH_ODDS.OU]

    await Promise.all([
      handleDataOdds_HDP(dataOdds_HDP, leagues, matchs, gameType, WBet, port, account),
      handleDataOdds_OU(dataOdds_OU, leagues, matchs, gameType, WBet, port, account)
    ])

    port.postMessage({
      type: 'CrawlDone',
      platformName: PLATFORM.WBET
    })

    const timeEnd = new Date().getTime()
    const doneLog = `Handle Data All Event Done. (${eventsLength}, ${timeEnd - timeStart}ms)`
    await accountLogToFile(account.platformName, account.loginID, doneLog, 'Program')

    if (isAccountActive(account.id)) {
      broadcastAccountLog(doneLog)
    } else return
  } catch (error) {
    throw new Error(
      `Error fetching odds: ${error instanceof Error ? error.message : String(error)}`
    )
  }
}
