/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-constant-condition */
import { setTimeout } from 'timers/promises'
import { parentPort } from 'worker_threads'

import { Account, clearTable, createModel, Setting } from '@db/model'
import dataCrawlByPlatformSchema from '@db/schema/dataCrawlByPlatform'
import { SettingSchemaType } from '@db/schema/setting'
import { HttpsProxyAgent } from 'https-proxy-agent'

import { CONVERT_HDP, GAME_TYPES, MARKET_TYPES } from '@shared/common/constants'
import { AccountType, NameTeamType } from '@shared/common/types'
import {
  OPTIONS_PROXY,
  STATUS_ACCOUNT,
  STATUS_LOGIN,
  TYPE_ODD,
  TYPE_ODD_DETAIL
} from '@shared/main/constants'

import { accountLogToFile } from '@/worker/lib/accountLogToFile'
import { isAccountActive } from '@/worker/lib/checkAccount'
import { exitAccountWithLog, updateAccountAndNotify } from '@/worker/lib/exitAccountWithLog'
import {
  filterRecordsByMarket,
  getLeagueFilterBlockMessage,
  isCrawlCycleCancelled,
  startCrawlCycle,
  watchLeagueFilterChange
} from '@/worker/lib/filterRecordsByMarket'
import { findActiveAccount } from '@/worker/lib/findActiveAccount'
import { findStandardTeam } from '@/worker/lib/findStandardTeam'
import { isProxyConfigValid } from '@/worker/lib/isProxyConfigValid'
import {
  DataOddsEarly,
  DataOddsNormal,
  DataOddsResponse,
  UserInfoResponse
} from '@/worker/platform/3In1bet/common/types'
import {
  buildHdpDoubleUrl,
  buildPlatformUrl_3In1Bet,
  createPayload,
  formatStat,
  isArError
} from '@/worker/platform/3In1bet/helper'
import { PLATFORM } from '@/worker/platform/platform.config'

// Raw odds array indices are fixed by the 3in1Bet API response shape.
const ODD_CONFIGS = [
  {
    number: 0,
    hdpIdx: 10,
    homeOverIdx: 40,
    awayUnderIdx: 41,
    type: TYPE_ODD.HDP,
    typeOdd: TYPE_ODD_DETAIL.HDP,
    applyIndexCheck: true
  },
  {
    number: 0,
    hdpIdx: 12,
    homeOverIdx: 42,
    awayUnderIdx: 43,
    type: TYPE_ODD.OU,
    typeOdd: TYPE_ODD_DETAIL.OU,
    applyIndexCheck: false
  },
  {
    number: 1,
    hdpIdx: 14,
    homeOverIdx: 44,
    awayUnderIdx: 45,
    type: TYPE_ODD.HDP,
    typeOdd: TYPE_ODD_DETAIL.HDP,
    applyIndexCheck: true
  },
  {
    number: 1,
    hdpIdx: 16,
    homeOverIdx: 46,
    awayUnderIdx: 47,
    type: TYPE_ODD.OU,
    typeOdd: TYPE_ODD_DETAIL.OU,
    applyIndexCheck: false
  }
] as const

const TABLE_NAME = 'IIIin1Bet'

let gameType: string | null = null

const port = parentPort
if (!port) throw new Error('IllegalState')

watchLeagueFilterChange(() => {
  clearTable(TABLE_NAME)
  port.postMessage({ type: 'CrawlDone', platformName: PLATFORM['3IN1BET'] })
})

port.on('message', async (action: string) => {
  if (action === 'Start') {
    try {
      await handleCrawlData()
    } catch (error) {
      await accountLogToFile(
        'Error handleCrawlData Wbet',
        PLATFORM['3IN1BET'],
        JSON.stringify(error),
        'Program'
      )
    }
  }
})

const broadcastAccountLog = (textLog: string) => {
  Account.updateMany(
    {
      status: STATUS_ACCOUNT.LOGOUT,
      statusLogin: STATUS_LOGIN.SUCCESS,
      platformName: PLATFORM['3IN1BET'],
      statusDelete: 0
    },
    { textLog }
  )
  port.postMessage({ type: 'LogHandleData3in1Bet' })
}

const handleCrawlData = async () => {
  while (true) {
    const listAccount = Account.findAll({
      platformName: PLATFORM['3IN1BET'],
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

  const accountInfo = findActiveAccount(account.id)
  if (!accountInfo) return

  if (accountInfo.typeCrawl !== gameType) {
    await accountLogToFile(
      account.platformName,
      account.loginID,
      `GameType changed, refresh to sync.`,
      'Program'
    )

    exitAccountWithLog(port, account.id, 'GameType changed, check box refresh to sync.')

    return
  }

  const { status, data } = isProxyConfigValid(account)
  const { newIpAddress, newPort, newUsername, newPassword } = data

  const proxyUrl =
    status && account.proxyScope !== OPTIONS_PROXY.NONE
      ? `http://${newUsername}:${newPassword}@${newIpAddress}:${newPort}`
      : undefined

  const proxyAgent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined
  const payload = new URLSearchParams(createPayload(gameType))

  try {
    const arRes = await fetch(buildPlatformUrl_3In1Bet(account, 'AR'), {
      method: 'POST',
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        Origin: account.loginURL,
        Referer: account.loginURL + 'main/index.aspx',
        Cookie: account.cookie,
        ...(account.customIP ? { 'X-Forwarded-For': account.customIP } : {})
      },
      ...(proxyAgent && { agent: proxyAgent }),
      body: JSON.stringify({
        a: '',
        r: ''
      })
    })

    if (!arRes.ok) {
      throw new Error(`Request failed ${arRes.status}`)
    }
    const arResJson: unknown = await arRes.json()

    await accountLogToFile(
      account.platformName,
      account.loginID,
      `ArResJson: ${JSON.stringify(arResJson)}`,
      'Program'
    )

    if (isArError(arResJson) && arResJson.Au === 0) {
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
            givenCredit: '0',
            cookie: null,
            host: null,
            socketUrl: null
          },
          'LoggedAgain'
        )
      } else {
        exitAccountWithLog(port, account.id, 'Your account has been log off due to multiple login')
      }

      return
    }

    const userInfoRes = await fetch(buildPlatformUrl_3In1Bet(account, 'USER_INFO_PANEL_HOST'), {
      method: 'POST',
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        Origin: account.loginURL,
        Referer: account.loginURL + 'main/index.aspx',
        Cookie: account.cookie,
        ...(account.customIP ? { 'X-Forwarded-For': account.customIP } : {})
      },
      ...(proxyAgent && { agent: proxyAgent })
    })
    if (!userInfoRes.ok) {
      throw new Error(`Request failed ${userInfoRes.status}`)
    }

    const userInfoJson: unknown = await userInfoRes.json()
    const userInfo = userInfoJson as Partial<UserInfoResponse>

    if (!userInfo || !('BetCredit' in userInfo)) {
      throw new Error('Data userInfo is invalid or missing BetCredit property')
    }

    await accountLogToFile(
      account.platformName,
      account.loginID,
      `BetCredit: ${JSON.stringify(userInfo)}`,
      'Program'
    )

    updateAccountAndNotify(port, account.id, {
      currency: userInfo.Currency || 'USD',
      cashBalance: String(userInfo.Balance ?? '0'),
      outstanding: String(userInfo.Outstanding ?? '0'),
      givenCredit: String(userInfo.GivenCredit ?? '0'),
      credit: String(userInfo.BetCredit ?? '0')
    })

    await accountLogToFile(
      account.platformName,
      account.loginID,
      `Get Soccer ${gameType}...`,
      'Program'
    )

    if (!isAccountActive(account.id) || isCrawlCycleCancelled()) return

    const leagueFilterBlockMessage = getLeagueFilterBlockMessage([
      MARKET_TYPES.MAIN,
      MARKET_TYPES.BOOKING,
      MARKET_TYPES.SPECIFIC_15_MINS
    ])
    if (leagueFilterBlockMessage) {
      await accountLogToFile(
        account.platformName,
        account.loginID,
        leagueFilterBlockMessage,
        'Program'
      )
      updateAccountAndNotify(port, account.id, { textLog: leagueFilterBlockMessage })
      clearTable(TABLE_NAME)
      port.postMessage({ type: 'CrawlDone', platformName: PLATFORM['3IN1BET'] })
      return
    }

    broadcastAccountLog(`Get Soccer ${gameType}...`)

    const res = await fetch(buildPlatformUrl_3In1Bet(account, 'DATA_ODDS'), {
      method: 'POST',
      ...(proxyAgent && { agent: proxyAgent }),
      headers: {
        accept: 'application/json, text/javascript, */*',
        'accept-language': 'vi,en-US;q=0.9,en;q=0.8,ko;q=0.7',
        'content-type': 'application/json; charset=UTF-8',
        cookie: account.cookie,
        origin: account.loginURL,
        referer: buildHdpDoubleUrl(gameType, account.loginURL),
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
        'x-requested-with': 'XMLHttpRequest',
        ...(account.customIP ? { 'X-Forwarded-For': account.customIP } : {})
      },
      body: payload.toString()
    })

    if (!res.ok) {
      throw new Error(`Request failed ${res.status}`)
    }

    const text = await res.text()

    if (text === 'TimeOut') {
      throw new Error('DATA_ODDS_TIMEOUT')
    }

    const data = JSON.parse(text) as DataOddsResponse
    const dataOdds = [GAME_TYPES.EARLY, GAME_TYPES.TODAY].includes(gameType)
      ? ((data as DataOddsEarly).today ?? [])
      : ((data as DataOddsNormal).data ?? [])

    await handleData({ dataOdds, account })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('Error Crawl Data 3in1Bet:', message)

    await accountLogToFile(
      account.platformName,
      account.loginID,
      `Error Crawl Data 3in1Bet: ${message}`,
      'Program'
    )
    isAccountActive(account.id) &&
      port.postMessage({
        type: 'LoggedAgain',
        idAccount: account.id
      })
  }
}

const handleData = async ({ dataOdds, account }) => {
  clearTable('IIIin1Bet')
  if (!gameType || gameType === GAME_TYPES.NONE) return
  const IIIin1Bet = createModel('IIIin1Bet', dataCrawlByPlatformSchema)

  if (dataOdds.length === 0) {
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
      platformName: PLATFORM['3IN1BET']
    })
    return
  }

  let eventsLength = 0
  const timeStart = new Date().getTime()

  await accountLogToFile(
    account.platformName,
    account.loginID,
    `Data received. Processing in progress.`,
    'Program'
  )
  if (!isAccountActive(account.id)) return
  broadcastAccountLog(`Data received. Processing in progress.`)

  for (const dataOdd of dataOdds) {
    if (!isAccountActive(account.id) || isCrawlCycleCancelled()) return

    eventsLength += dataOdds.length

    if (dataOdd[4] !== 'Soccer') continue

    // Giải đấu
    const idLeague = dataOdd[3]
    const uuidLeague = dataOdd[34]
    const nameLeague = dataOdd[37] || 'Unknown League'

    // Trận đấu
    const idEvent = dataOdd[0]
    const nameHome = dataOdd[38] || 'Unknown Home Team'
    const nameAway = dataOdd[39] || 'Unknown Away Team'
    const date = dataOdd[56]
    const time = dataOdd[53]

    const upperNameLeague = nameLeague.toUpperCase()
    const market = upperNameLeague.includes('BOOKINGS')
      ? MARKET_TYPES.BOOKING
      : upperNameLeague.includes('SPECIFIC 15 MINS')
        ? MARKET_TYPES.SPECIFIC_15_MINS
        : MARKET_TYPES.MAIN

    if (market === MARKET_TYPES.MAIN && /\s-|-\s/.test(nameLeague)) continue

    if ([nameLeague, nameHome, nameAway].some((name) => name.includes('Unknown'))) continue

    const baseLeagueName = nameLeague.replace(/\s*-\s*(BOOKINGS|SPECIFIC 15 MINS)\s*$/i, '').trim()
    const removeTeamSuffix = (name: string): string =>
      market === MARKET_TYPES.BOOKING
        ? name.replace(/\s*\(\s*Total Bookings\s*\)\s*$/i, '').trim()
        : name.replace(/\s*\(\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}\s*\)\s*$/, '').trim()
    const baseHomeName = removeTeamSuffix(nameHome)
    const baseAwayName = removeTeamSuffix(nameAway)

    const standardHomeName = findStandardTeam({
      nameTeam: baseHomeName,
      nameLeague: baseLeagueName,
      platform: PLATFORM['3IN1BET']
    }) as NameTeamType

    const standardAwayName = findStandardTeam({
      nameTeam: baseAwayName,
      nameLeague: baseLeagueName,
      platform: PLATFORM['3IN1BET']
    }) as NameTeamType

    // index check đội nào mạnh
    const indexCheck = dataOdd[24]
    const score = GAME_TYPES.RUNNING == gameType && `${dataOdd[7]}-${dataOdd[8]}`
    const stat = GAME_TYPES.RUNNING == gameType && dataOdd[53]

    // Cấu hình các loại kèo
    const configs = ODD_CONFIGS.map((cfg) => {
      const rawHdp = dataOdd[cfg.hdpIdx]
      return {
        number: cfg.number,
        score,
        stat,
        hdp_point: cfg.applyIndexCheck ? (indexCheck === 0 ? rawHdp : rawHdp * -1) : rawHdp,
        home_over: dataOdd[cfg.homeOverIdx],
        away_under: dataOdd[cfg.awayUnderIdx],
        type: cfg.type,
        typeOdd: cfg.typeOdd,
        HDP: CONVERT_HDP[rawHdp]
      }
    })

    // Lọc bỏ config có chứa -999
    const validConfigs = configs.filter((cfg) => {
      return cfg.hdp_point !== -999 && cfg.home_over !== -999 && cfg.away_under !== -999
    })

    // Map ra dữ liệu insert
    const records = validConfigs.map((cfg) => ({
      market,
      gameType,
      platform: PLATFORM['3IN1BET'],
      idLeague,
      uuidLeague,
      nameLeague,
      idEvent,
      isHomeStrong: indexCheck,
      nameHome,
      nameAway,
      league: standardHomeName?.league || baseLeagueName,
      home: standardHomeName?.team || baseHomeName,
      away: standardAwayName?.team || baseAwayName,
      redCard: GAME_TYPES.RUNNING == gameType ? '0-0' : null,
      date,
      time,
      score: cfg?.score || null,
      stat: formatStat(cfg?.stat || null),
      number: cfg.number,
      hdp_point: cfg.hdp_point,
      home_over: cfg.home_over,
      away_under: cfg.away_under,
      type: cfg.type,
      typeOdd: cfg.typeOdd,
      HDP: cfg.HDP
    }))

    if (records.length !== 0) {
      IIIin1Bet.insertMany(
        filterRecordsByMarket(records, (textLog) =>
          updateAccountAndNotify(port, account.id, { textLog })
        )
      )
    }
  }

  port.postMessage({
    type: 'CrawlDone',
    platformName: PLATFORM['3IN1BET']
  })
  const timeEnd = new Date().getTime()
  await accountLogToFile(
    account.platformName,
    account.loginID,
    `Handle Data Odds Done All. (${eventsLength}, ${timeEnd - timeStart}ms)`,
    'Program'
  )
  if (!isAccountActive(account.id)) return
  broadcastAccountLog(`Handle Data Odds Done All. (${eventsLength}, ${timeEnd - timeStart}ms)`)
}
