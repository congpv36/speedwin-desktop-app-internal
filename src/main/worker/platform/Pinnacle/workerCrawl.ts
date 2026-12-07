/* eslint-disable no-constant-condition */
import { setTimeout } from 'timers/promises'
import { parentPort } from 'worker_threads'

import { Account, clearTable, createModel, Setting } from '@db/model'
import dataCrawlByPlatformSchema from '@db/schema/dataCrawlByPlatform'
import { SettingSchemaType } from '@db/schema/setting'
import fetch from 'node-fetch'

import { CONVERT_HDP, GAME_TYPES } from '@shared/common/constants'
import { AccountType, NameTeamType } from '@shared/common/types'
import { STATUS_ACCOUNT, STATUS_LOGIN } from '@shared/main/constants'

import { accountLogToFile } from '@/worker/lib/accountLogToFile'
import { isAccountActive } from '@/worker/lib/checkAccount'
import { checkGameType } from '@/worker/lib/checkGameType'
import { exitAccountWithLog, updateAccountAndNotify } from '@/worker/lib/exitAccountWithLog'
import { findActiveAccount } from '@/worker/lib/findActiveAccount'
import { findStandardTeam } from '@/worker/lib/findStandardTeam'
import { formatName } from '@/worker/lib/formatName'
import { insertRecords } from '@/worker/lib/insertRecords'
import { systemLogToFile } from '@/worker/lib/systemLogToFile'
import { toPositiveNumber } from '@/worker/lib/toPositiveNumber'
import { getBalancePinnacle } from '@/worker/platform/Pinnacle/actions/getBalance'
import { keepAlivePinnacle } from '@/worker/platform/Pinnacle/actions/keepAlive'
import {
  EXCLUDED_LEAGUE_KEYWORDS,
  MARKET_CONFIGS,
  SOCCER_SPORT_ID
} from '@/worker/platform/Pinnacle/common/contants'
import {
  PinnacleMarket,
  PinnacleMatchup,
  PinnacleSession
} from '@/worker/platform/Pinnacle/common/types'
import {
  americanToMalayOdds,
  buildApiUrl,
  buildProxyAgent,
  buildSessionHeaders,
  formatProblem,
  getParticipant,
  isSameLocalDay,
  parseLiveInfo,
  parseSession
} from '@/worker/platform/Pinnacle/helper'
import { PLATFORM } from '@/worker/platform/platform.config'

let gameType: string | null = null

const port = parentPort
if (!port) throw new Error('IllegalState')

port.on('message', async (action: string) => {
  if (action == 'Start') {
    try {
      await handleCrawlData()
    } catch (error) {
      await systemLogToFile(`Error Handle Crawl Data Pinnacle: ${JSON.stringify(error)}`, 'Error')
    }
  }
})

class SessionExpiredError extends Error {}

const broadcastAccountLog = (textLog: string) => {
  Account.updateMany(
    {
      status: STATUS_ACCOUNT.LOGOUT,
      statusLogin: STATUS_LOGIN.SUCCESS,
      platformName: PLATFORM.PINNACLE,
      statusDelete: 0
    },
    { textLog }
  )
  port.postMessage({ type: `LogHandleData${PLATFORM.PINNACLE}` })
}

const notifyProgress = async (account: AccountType, message: string) => {
  await accountLogToFile(account.platformName, account.loginID, message, 'Program')
  if (!isAccountActive(account.id)) return false

  broadcastAccountLog(message)
  return true
}

const notifyCrawlDone = () => {
  port.postMessage({
    type: 'CrawlDone',
    platformName: PLATFORM.PINNACLE
  })
}

const isCrawlActive = (account: AccountType) =>
  !!gameType && isAccountActive(account.id) && checkGameType(account.platformName, gameType)

const triggerRelogin = async (account: AccountType, message: string) => {
  await accountLogToFile(account.platformName, account.loginID, message, 'Program')
  clearTable(PLATFORM.PINNACLE)

  const dataAccount = findActiveAccount(account.id)
  if (!dataAccount) return

  if (dataAccount.checkBoxAutoLogin == 1) {
    updateAccountAndNotify(
      port,
      account.id,
      {
        statusLogin: STATUS_LOGIN.FAIL,
        textLog: 'Logged Again ...',
        currency: null,
        credit: '0',
        cashBalance: '0',
        outstanding: '0',
        givenCredit: '0'
      },
      'LoggedAgain'
    )
  } else {
    exitAccountWithLog(port, account.id, message)
  }
}

const handleCrawlData = async () => {
  while (true) {
    const listAccount = Account.findAll({
      platformName: PLATFORM.PINNACLE,
      status: STATUS_ACCOUNT.LOGOUT,
      statusLogin: STATUS_LOGIN.SUCCESS,
      statusDelete: 0
    }) as AccountType[]

    if (!listAccount.length) {
      await setTimeout(1000)
      continue
    }

    for (const account of listAccount) {
      await fnCrawlData(account)
      await setTimeout(5000)
    }
  }
}

const fetchJson = async <T>(
  url: string,
  session: PinnacleSession,
  account: AccountType
): Promise<T> => {
  const { proxyAgent } = buildProxyAgent(account)
  const res = await fetch(url, {
    method: 'GET',
    headers: buildSessionHeaders(session, account),
    ...(proxyAgent && { agent: proxyAgent })
  })

  const raw = await res.text()

  if (res.status === 401 || res.status === 403) {
    throw new SessionExpiredError(formatProblem(raw, res.status))
  }

  if (!res.ok) {
    throw new Error(`Request ${url} failed: ${formatProblem(raw, res.status)}`)
  }

  return JSON.parse(raw) as T
}

const fetchSoccerData = async (session: PinnacleSession, account: AccountType) => {
  const isRunning = gameType === GAME_TYPES.RUNNING
  const base = `sports/${SOCCER_SPORT_ID}`

  const matchupsPath = isRunning
    ? `${base}/matchups/live?withSpecials=false`
    : `${base}/matchups?withSpecials=false&brandId=0`
  const marketsPath = isRunning
    ? `${base}/markets/live/straight?primaryOnly=false&withSpecials=false`
    : `${base}/markets/straight?primaryOnly=false&withSpecials=false`

  const [matchups, markets] = await Promise.all([
    fetchJson<PinnacleMatchup[]>(buildApiUrl(session, matchupsPath), session, account),
    fetchJson<PinnacleMarket[]>(buildApiUrl(session, marketsPath), session, account)
  ])

  return { matchups, markets }
}

const isMatchupInGameType = (matchup: PinnacleMatchup, now: Date) => {
  if (matchup.type !== 'matchup') return false
  if (matchup.units && matchup.units !== 'Regular') return false
  if (matchup.parentId && !(matchup.isLive && matchup.liveMode)) return false

  const leagueName = matchup.league?.name?.toLowerCase() ?? ''
  if (EXCLUDED_LEAGUE_KEYWORDS.some((keyword) => leagueName.includes(keyword))) return false

  if (!getParticipant(matchup, 'home') || !getParticipant(matchup, 'away')) return false

  if (gameType === GAME_TYPES.RUNNING) return matchup.isLive

  if (matchup.isLive) return false

  const start = new Date(matchup.startTime)
  if (gameType === GAME_TYPES.TODAY) return isSameLocalDay(start, now)
  if (gameType === GAME_TYPES.EARLY)
    return start.getTime() > now.getTime() && !isSameLocalDay(start, now)

  return false
}

const fnCrawlData = async (account: AccountType) => {
  const settings = Setting.findAll() as SettingSchemaType[]
  if (!settings.length) return

  gameType = settings[0].gameType
  if (!gameType || gameType === GAME_TYPES.NONE) return

  const accountInfo = findActiveAccount(account.id)
  if (!accountInfo) return

  if (accountInfo.typeCrawl !== gameType) {
    await accountLogToFile(
      account.platformName,
      account.loginID,
      'GameType changed, refresh to sync.',
      'Program'
    )
    exitAccountWithLog(port, account.id, 'GameType changed, check box refresh to sync.')

    clearTable(PLATFORM.PINNACLE)
    return
  }

  const session = parseSession(accountInfo.token)
  if (!session?.sessionToken) {
    await triggerRelogin(account, 'Pinnacle session not found.')
    return
  }

  const keepAlive = await keepAlivePinnacle(accountInfo)
  if (keepAlive.ErrorCode === 107) {
    await triggerRelogin(account, keepAlive.Message)
    return
  }

  const { ErrorCode, Message, cashBalance, outstanding, givenCredit, credit, currency } =
    await getBalancePinnacle(accountInfo)

  if (ErrorCode !== 0) {
    await triggerRelogin(account, `Get balance failed: ${Message}`)
    return
  }

  const balanceUpdated = updateAccountAndNotify(port, account.id, {
    cashBalance,
    outstanding,
    givenCredit,
    credit,
    currency
  })
  if (!balanceUpdated) return

  try {
    if (!(await notifyProgress(account, `Get Soccer ${gameType}...`))) return

    const { matchups, markets } = await fetchSoccerData(session, accountInfo)

    const now = new Date()
    const validMatchups = matchups.filter((matchup) => isMatchupInGameType(matchup, now))

    if (!validMatchups.length) {
      await notifyProgress(account, `Soccer ${gameType}: No data.`)
      clearTable(PLATFORM.PINNACLE)
      notifyCrawlDone()
      return
    }

    await handleData({ matchups: validMatchups, markets, account })
  } catch (error) {
    if (error instanceof SessionExpiredError) {
      await triggerRelogin(account, `Session expired: ${error.message}`)
      return
    }

    const message = error instanceof Error ? error.message : String(error)
    console.error('Error Crawl Data Pinnacle:', message)

    await accountLogToFile(
      account.platformName,
      account.loginID,
      `Error Crawl Data Pinnacle: ${message}`,
      'Program'
    )
    clearTable(PLATFORM.PINNACLE)
  }
}

const handleData = async ({
  matchups,
  markets,
  account
}: {
  matchups: PinnacleMatchup[]
  markets: PinnacleMarket[]
  account: AccountType
}) => {
  if (!gameType || gameType === GAME_TYPES.NONE) return

  const timeStart = Date.now()
  const records: Record<string, unknown>[] = []

  const marketsByMatchup = new Map<number, PinnacleMarket[]>()
  for (const market of markets) {
    if (market.status !== 'open') continue
    const list = marketsByMatchup.get(market.matchupId)
    if (list) list.push(market)
    else marketsByMatchup.set(market.matchupId, [market])
  }

  const isRunning = gameType === GAME_TYPES.RUNNING

  for (const matchup of matchups) {
    if (!isCrawlActive(account)) {
      await notifyProgress(account, 'GameType changed during crawl, stop processing.')
      return
    }

    const matchupMarkets = marketsByMatchup.get(matchup.id)
    if (!matchupMarkets?.length) continue

    const home = getParticipant(matchup, 'home')?.name.trim() ?? ''
    const away = getParticipant(matchup, 'away')?.name.trim() ?? ''
    const leagueId = matchup.league.id
    const leagueName = matchup.league.name

    const dateEvent = new Date(matchup.startTime)
    const date = dateEvent.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit' })
    const time = dateEvent.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

    const { score, redCard, stat } = isRunning
      ? parseLiveInfo(matchup)
      : { score: null, redCard: null, stat: null }

    if (isRunning && !score && !stat) continue

    const standardHomeName = findStandardTeam({
      nameTeam: formatName(home),
      nameLeague: formatName(leagueName),
      platform: PLATFORM.PINNACLE
    }) as NameTeamType

    const standardAwayName = findStandardTeam({
      nameTeam: formatName(away),
      nameLeague: formatName(leagueName),
      platform: PLATFORM.PINNACLE
    }) as NameTeamType

    for (const config of MARKET_CONFIGS) {
      const firstPoint = (m: PinnacleMarket) =>
        Number(m.prices.find((p) => p.designation === config.sides[0])?.points ?? 0)

      const lines = matchupMarkets
        .filter((m) => m.type === config.marketType && m.period === config.period)
        .sort(
          (a, b) => Number(a.isAlternate) - Number(b.isAlternate) || firstPoint(a) - firstPoint(b)
        )

      for (const line of lines) {
        const first = line.prices.find((p) => p.designation === config.sides[0])
        const second = line.prices.find((p) => p.designation === config.sides[1])
        if (!first || !second || first.points === undefined) continue

        const homeOver = americanToMalayOdds(first.price)
        const awayUnder = americanToMalayOdds(second.price)

        if (homeOver === 0 || awayUnder === 0) continue

        const hdpPoint = Number(first.points)

        records.push({
          gameType,
          date,
          time,
          platform: PLATFORM.PINNACLE,
          idLeague: leagueId,
          nameLeague: leagueName,
          idEvent: matchup.id,
          nameHome: home,
          nameAway: away,
          number: config.number,
          score,
          redCard,
          stat,
          type: config.type,
          altLineId: line.version,
          hdp_point: hdpPoint,
          home_over: homeOver,
          away_under: awayUnder,
          typeOdd: config.typeOdd,
          league: standardHomeName?.league || leagueName,
          home: standardHomeName?.team || home,
          away: standardAwayName?.team || away,
          specialOdd: line.isAlternate ? 0 : 1,
          betType: config.betType,
          HDP: CONVERT_HDP[toPositiveNumber(hdpPoint)]
        })
      }
    }
  }

  if (!isCrawlActive(account)) return

  clearTable(PLATFORM.PINNACLE)
  if (records.length > 0) {
    insertRecords(records, createModel(PLATFORM.PINNACLE, dataCrawlByPlatformSchema))
  }
  notifyCrawlDone()

  await notifyProgress(
    account,
    `Handle Data Event Done All. (${matchups.length} matches, ${records.length} lines, ${Date.now() - timeStart}ms)`
  )
}
