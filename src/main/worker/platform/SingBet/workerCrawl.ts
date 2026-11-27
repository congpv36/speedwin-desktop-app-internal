/* eslint-disable no-constant-condition */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { setTimeout } from 'timers/promises'
import { parentPort } from 'worker_threads'

import { Account, clearTable, createModel, RecordData, Setting } from '@db/model'
import dataCrawlByPlatformSchema from '@db/schema/dataCrawlByPlatform'
import { SettingSchemaType } from '@db/schema/setting'

import { GAME_TYPES, MARKET_TYPES } from '@shared/common/constants'
import { AccountType, NameTeamType } from '@shared/common/types'
import { STATUS_ACCOUNT, STATUS_LOGIN } from '@shared/main/constants'

import { accountLogToFile } from '@/worker/lib/accountLogToFile'
import { isAccountActive } from '@/worker/lib/checkAccount'
import { checkGameType } from '@/worker/lib/checkGameType'
import { logAndNotify } from '@/worker/lib/exitAccountWithLog'
import {
  filterRecordsByMarket,
  getLeagueFilterBlockMessage,
  isCrawlCycleCancelled,
  startCrawlCycle,
  watchLeagueFilterChange
} from '@/worker/lib/filterRecordsByMarket'
import { findStandardTeam } from '@/worker/lib/findStandardTeam'
import { insertRecords } from '@/worker/lib/insertRecords'
import { systemLogToFile } from '@/worker/lib/systemLogToFile'
import { PLATFORM } from '@/worker/platform/platform.config'
import { getBalanceSingBet } from '@/worker/platform/SingBet/actions/getBalance'
import { getDataSingBet } from '@/worker/platform/SingBet/actions/getData'
import { MARKET_CONFIG, PREFIXES } from '@/worker/platform/SingBet/common/constants'
import { parseTimeText, pushRecord } from '@/worker/platform/SingBet/helper'

let gameType: string | null = null

const SUPPORTED_MARKETS: string[] = [MARKET_TYPES.MAIN, MARKET_TYPES.BOOKING]

const port = parentPort
if (!port) throw new Error('IllegalState')

watchLeagueFilterChange(() => {
  clearTable(PLATFORM.SINGBET)
  port.postMessage({ type: 'CrawlDone', platformName: PLATFORM.SINGBET })
})

port.on('message', async (action: string) => {
  if (action == 'Start') {
    try {
      await handleCrawlData()
    } catch (error) {
      await systemLogToFile(`Error Handle Crawl Data SingBet: ${JSON.stringify(error)}`, 'Error')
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
      platformName: PLATFORM.SINGBET,
      statusDelete: 0
    },
    { textLog }
  )
  port.postMessage({ type: 'LogHandleDataSingBet' })
}

const notifyLoggedAgain = (id: string) =>
  isAccountActive(id) && port.postMessage({ type: 'LoggedAgain', idAccount: id })

const handleCrawlData = async () => {
  while (true) {
    const listAccount = Account.findAll({
      platformName: PLATFORM.SINGBET,
      status: STATUS_ACCOUNT.LOGOUT,
      statusLogin: STATUS_LOGIN.SUCCESS,
      statusDelete: 0
    }) as AccountType[]

    if (!listAccount.length) {
      await setTimeout(2000)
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

  const { ErrorCode, Message, credit, cashBalance, outstanding, givenCredit, currency } =
    await getBalanceSingBet(account)

  if (ErrorCode == 106 || ErrorCode == -1) {
    await accountLogToFile(account.platformName, account.loginID, `${Message}`, 'Program')

    notifyLoggedAgain(account.id)

    return
  }

  if (ErrorCode !== 0) return

  updateAccountAndNotify(account.id, { credit, cashBalance, outstanding, givenCredit, currency })

  if (!isAccountActive(account.id) || isCrawlCycleCancelled()) return

  const leagueFilterBlockMessage = getLeagueFilterBlockMessage(SUPPORTED_MARKETS)
  if (leagueFilterBlockMessage) {
    await logAndNotify(port, account, leagueFilterBlockMessage)
    clearTable(PLATFORM.SINGBET)
    port.postMessage({ type: 'CrawlDone', platformName: PLATFORM.SINGBET })
    return
  }

  const markets = SUPPORTED_MARKETS.filter(
    (market) => filterRecordsByMarket([{ market }]).length > 0
  )

  const data: any[] = []
  const noDataMessages: string[] = []

  for (const market of markets) {
    if (!isAccountActive(account.id) || isCrawlCycleCancelled()) return

    const label = market === MARKET_TYPES.BOOKING ? `${gameType} Bookings` : gameType

    broadcastAccountLog(`Get Soccer ${label}...`)

    const { code, message, data: events } = await getDataSingBet(account, gameType, market)

    if (code == -1) {
      notifyLoggedAgain(account.id)

      return
    }

    if (code != 0) {
      noDataMessages.push(message)
      continue
    }

    data.push(...events.map((event) => ({ ...event, market })))
  }

  if (!data.length) {
    if (isAccountActive(account.id)) {
      broadcastAccountLog(noDataMessages.join(' ') || `Soccer ${gameType}: No data.`)
    }
    clearTable(PLATFORM.SINGBET)

    port.postMessage({
      type: 'CrawlDone',
      platformName: PLATFORM.SINGBET
    })
    return
  }

  try {
    if (isAccountActive(account.id)) {
      broadcastAccountLog('Data received. Processing started...')
    }

    await handleData({ data, account })
  } catch (error) {
    console.log('Function handleData SingBet error:', error)
  }
}

const handleData = async ({ data, account }) => {
  clearTable(PLATFORM.SINGBET)

  if (!gameType || gameType === GAME_TYPES.NONE) return
  const SingBet = createModel(PLATFORM.SINGBET, dataCrawlByPlatformSchema)

  const timeStart = new Date().getTime()
  const records: any[] = []
  const eventsLength = data.length

  for (const event of data) {
    if (!isCrawlActive(account) || isCrawlCycleCancelled()) return

    const game = event?.game
    if (!game || !game.LEAGUE || !game.TEAM_H || !game.TEAM_C) {
      console.log('SingBet Invalid event structure...')
      continue
    }

    const league = game.LEAGUE?.trim()
    if (!league) continue

    if (league.includes('EFootball -')) continue

    const nameLeague = league
    const nameHome = game.TEAM_H.trim()
    const nameAway = game.TEAM_C.trim()

    const isRunning = gameType === GAME_TYPES.RUNNING

    const standardHomeName = findStandardTeam({
      nameTeam: nameHome,
      nameLeague: nameLeague,
      platform: PLATFORM.SINGBET
    }) as NameTeamType

    const standardAwayName = findStandardTeam({
      nameTeam: nameAway,
      nameLeague: nameLeague,
      platform: PLATFORM.SINGBET
    }) as NameTeamType

    const [md, rawTime] = game.DATETIME.split(' ')
    const [month, day] = md.split('-')
    const [h, m] = rawTime.match(/\d+/g).map(Number)

    const hour = rawTime.endsWith('p') ? (h % 12) + 12 : h % 12

    const date = `${month}/${day}`
    const time = `${String(hour).padStart(2, '0')}:${String(m).padStart(2, '0')}`

    const base = {
      market: event.market ?? MARKET_TYPES.MAIN,

      gameType,
      platform: PLATFORM.SINGBET,
      idLeague: game.LID,
      nameLeague,
      idEvent: game.GIDM,
      nameHome,
      nameAway,
      isHomeStrong: Number(game.STRONG === 'H'),
      date,
      time,
      score: isRunning ? `${game.SCORE_H}-${game.SCORE_C}` : null,
      redCard: isRunning ? `${game.REDCARD_H}-${game.REDCARD_C}` : null,
      stat: isRunning ? parseTimeText(game.RETIMESET) : null,
      league: standardHomeName?.league || nameLeague,
      home: standardHomeName?.team || nameHome,
      away: standardAwayName?.team || nameAway
    }

    const mode = isRunning ? MARKET_CONFIG.RUNNING : MARKET_CONFIG.NORMAL

    for (const [typeOdd, markets] of Object.entries(mode)) {
      for (const market of markets) {
        for (const prefix of PREFIXES) {
          pushRecord({
            records,
            base,
            game,
            gid: `${prefix}${market.gid}`,
            ratioKey: `${prefix}${market.ratio}`,
            rh: `${prefix}${market.rh}`,
            rc: `${prefix}${market.rc}`,
            rs: market.rs == '' ? '' : `${prefix}${market.rs}`,
            number: market.number,
            typeOdd
          })
        }
      }
    }

    if (records.length) {
      insertRecords(records, SingBet, (message) => logAndNotify(port, account, message))
    }
  }

  port.postMessage({
    type: 'CrawlDone',
    platformName: PLATFORM.SINGBET
  })

  const timeEnd = new Date().getTime()
  if (!isAccountActive(account.id)) return
  broadcastAccountLog(`Event processing completed. (${eventsLength}, ${timeEnd - timeStart}ms)`)
}
