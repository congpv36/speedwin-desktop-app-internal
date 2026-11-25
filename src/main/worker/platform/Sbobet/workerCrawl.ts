/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-constant-condition */
import { setTimeout } from 'timers/promises'
import { parentPort } from 'worker_threads'

import {
  Account,
  clearTable,
  createModel,
  EventSbobet,
  LeagueSbobet,
  NameLeague,
  RecordData,
  Setting
} from '@db/model'
import dataCrawlByPlatformSchema from '@db/schema/dataCrawlByPlatform'
import { EventSbobetType } from '@db/schema/eventSbobet'
import { SettingSchemaType } from '@db/schema/setting'
import { HttpsProxyAgent } from 'https-proxy-agent'
import fetch from 'node-fetch'

import { CONVERT_HDP, GAME_TYPES, MARKET_TYPES, SPREAD, TOTAL } from '@shared/common/constants'
import {
  AccountType,
  DataCrawlType,
  LeagueType,
  NameLeagueType,
  NameTeamType
} from '@shared/common/types'
import { OPTIONS_PROXY, STATUS_ACCOUNT, STATUS_LOGIN } from '@shared/main/constants'

import { PLATFORM } from '../platform.config'
import { getBalanceSbobet } from './actions/getBalance'
import { checkCloudflare, getDataPreset, getMatchMinute, parseGraphQLResponse } from './helper'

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
import { findStandardTeam } from '@/worker/lib/findStandardTeam'
import { insertRecords } from '@/worker/lib/insertRecords'
import { isProxyConfigValid } from '@/worker/lib/isProxyConfigValid'
import { systemLogToFile } from '@/worker/lib/systemLogToFile'
import { toPositiveNumber } from '@/worker/lib/toPositiveNumber'
import { SBO_CONFIG, SBO_CONFIG_TYPE_ODD } from '@/worker/platform/Sbobet/common/constants'

let gameType: string | null = null

const port = parentPort
if (!port) throw new Error('IllegalState')

watchLeagueFilterChange(() => {
  clearTable(PLATFORM.SBOBET)
  port.postMessage({ type: 'CrawlDone', platformName: PLATFORM.SBOBET })
})

port.on('message', async (action: string) => {
  if (action == 'Start') {
    try {
      await handleCrawlData()
    } catch (error) {
      await systemLogToFile(`Error Handle Crawl Data Sbobet: ${JSON.stringify(error)}`, 'Error')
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

const handleUnauthenticated = (data: any, account: AccountType): boolean => {
  if (!data?.errors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED')) return false

  const dataAccount = findActiveAccount(account.id)
  if (!dataAccount) return true

  if (dataAccount.checkBoxAutoLogin == 1) {
    updateAccountAndNotify(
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
    exitAccountWithLog(account.id, 'UNAUTHENTICATED')
  }

  return true
}

const broadcastAccountLog = (textLog: string) => {
  Account.updateMany(
    {
      status: STATUS_ACCOUNT.LOGOUT,
      statusLogin: STATUS_LOGIN.SUCCESS,
      platformName: PLATFORM.SBOBET,
      statusDelete: 0
    },
    { textLog }
  )
  port.postMessage({ type: 'LogHandleDataSbobet' })
}

const handleCrawlData = async () => {
  while (true) {
    const listAccount = Account.findAll({
      platformName: PLATFORM.SBOBET,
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

      clearTable('EventSbobet')
      clearTable('LeagueSbobet')
      clearTable(PLATFORM.SBOBET)
    }
  }
}
const fnCrawlData = async (account: AccountType) => {
  await accountLogToFile(
    account.platformName,
    account.loginID,
    'Data Scraping In Progress...',
    'Program'
  )
  broadcastAccountLog('Data Scraping In Progress...')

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

  const { ErrorCode, Message, credit, cashBalance, outstanding, givenCredit, currency } =
    (await getBalanceSbobet(account)) as any

  if (ErrorCode !== 0) {
    await accountLogToFile(account.platformName, account.loginID, `${Message}`, 'Program')

    if (ErrorCode == -2) {
      exitAccountWithLog(account.id, Message)
      return
    }

    const dataAccount = findActiveAccount(account.id)
    if (!dataAccount) return

    if (dataAccount.checkBoxAutoLogin == 1) {
      updateAccountAndNotify(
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
      exitAccountWithLog(account.id, Message)
    }

    return
  }
  updateAccountAndNotify(account.id, { credit, cashBalance, outstanding, givenCredit, currency })

  const leagueFilterBlockMessage = getLeagueFilterBlockMessage([MARKET_TYPES.MAIN])
  if (leagueFilterBlockMessage) {
    await logAndNotify(port, account, leagueFilterBlockMessage)
    clearTable(PLATFORM.SBOBET)
    port.postMessage({ type: 'CrawlDone', platformName: PLATFORM.SBOBET })
    return
  }

  try {
    const timeStart = new Date().getTime()
    await accountLogToFile(
      account.platformName,
      account.loginID,
      `Get Soccer ${gameType}...`,
      'Program'
    )
    if (isAccountActive(account.id)) {
      broadcastAccountLog(`Get Soccer ${gameType}...`)
    } else return

    const fetchTokenUrl = `${account.host}${SBO_CONFIG.FETCH_TOKEN}`
    const headersGetToken = {
      Accept: 'application/json, text/plain, */*',
      'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8',
      Connection: 'keep-alive',
      'Content-Length': '0',
      Referer: account.host,
      'Sec-Fetch-Dest': 'empty',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'same-site',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
      'sec-ch-ua': '"Chromium";v="136", "Google Chrome";v="136", "Not.A/Brand";v="99"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      Cookie: account.cookie,
      ...(account.customIP ? { 'X-Forwarded-For': account.customIP } : {})
    }

    const resToken = await fetch(fetchTokenUrl, {
      method: 'GET',
      headers: headersGetToken,
      ...(proxyAgent && { agent: proxyAgent })
    })

    const tokenData = await resToken.json()
    const authToken = tokenData.authToken
    const oddsToken = tokenData.oddsToken

    const headers = {
      accept: '*/*',
      'accept-language': 'en-US,en;q=0.9,vi;q=0.8',
      authorization: authToken,
      'content-type': 'application/json',
      referer: account.host,
      'sec-ch-ua': '"Chromium";v="136", "Google Chrome";v="136", "Not.A/Brand";v="99"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
      ...(account.customIP ? { 'X-Forwarded-For': account.customIP } : {})
    }

    const DataPreset = getDataPreset(gameType)
    if (Object.keys(DataPreset).length === 0) return

    const variablesString = encodeURIComponent(
      JSON.stringify({
        query: {
          sport: 'Soccer',
          filter: DataPreset,
          oddsCategory: 'All',
          eventIds: [],
          tournamentIds: [],
          tournamentNames: [],
          timeZone: 'UTC__4'
        }
      })
    )
    const fetchEventsQuery = `${new URL(SBO_CONFIG.FETCH_EVENT)}?operationName=EventsQuery&variables=${variablesString}&extensions=${encodeURIComponent(
      JSON.stringify({
        persistedQuery: {
          version: 1,
          sha256Hash: SBO_CONFIG.SHA256_HASH_EVENTS_QUERY
        }
      })
    )}`

    const fetchEventResultsQuery = `${new URL(SBO_CONFIG.FETCH_EVENT)}?operationName=EventResultsQuery&variables=${variablesString}&extensions=${encodeURIComponent(
      JSON.stringify({
        persistedQuery: {
          version: 1,
          sha256Hash: SBO_CONFIG.SHA256_HASH_EVENTS_RESULTS_QUERY
        }
      })
    )}`

    const fetchOptions = {
      method: 'GET',
      headers,
      ...(proxyAgent && { agent: proxyAgent })
    }

    const [resEventsQuery, resEventResultsQuery] = await Promise.all([
      fetch(fetchEventsQuery, fetchOptions),
      fetch(fetchEventResultsQuery, fetchOptions)
    ])

    await checkCloudflare(resEventsQuery, account)
    await checkCloudflare(resEventResultsQuery, account)

    const parsedEventsQuery = await parseGraphQLResponse(resEventsQuery, 'EventsQuery')
    if (parsedEventsQuery.error) throw parsedEventsQuery.error

    const dataSbobet = parsedEventsQuery
    if (handleUnauthenticated(dataSbobet, account)) return

    const parsedEventResultsQuery = await parseGraphQLResponse(
      resEventResultsQuery,
      'EventResultsQuery'
    )
    if (parsedEventResultsQuery.error) throw parsedEventResultsQuery.error
    const dataSbobetEvent = parsedEventResultsQuery
    if (handleUnauthenticated(dataSbobetEvent, account)) return

    if (dataSbobet?.data?.events?.length === 0) return
    if (dataSbobetEvent?.data?.events?.length === 0) return

    const hasLeagueData = await handleDataLeague({ dataSbobet, account })
    if (hasLeagueData) {
      await handleDataSbobetEvent({ dataSbobetEvent, account })
      await handleDataSbobetOdds({ dataSbobetEvent, account, oddsToken, authToken, proxyAgent })
    }

    const settings = Setting.findAll() as SettingSchemaType[]
    if (gameType != settings[0].gameType) return

    port.postMessage({
      type: 'CrawlDone',
      platformName: PLATFORM.SBOBET
    })

    const timeEnd = new Date().getTime()
    const doneLog = `Handle Data Sbobet Done. (${timeEnd - timeStart}ms)`
    await accountLogToFile(account.platformName, account.loginID, doneLog, 'Program')

    if (isAccountActive(account.id)) {
      broadcastAccountLog(doneLog)
    }
  } catch (error) {
    console.error('Fetch error:', error)

    const errorMessage =
      'Unable to connect to the server. Please check your network connection or try again later.'
    const message = error instanceof Error ? error.message : errorMessage

    await accountLogToFile(
      account.platformName,
      account.loginID,
      `Error Crawl Data Sbobet: ${message}`,
      'Program'
    )

    if (error instanceof Error && (error as any).type === 'PERSISTED_QUERY_NOT_FOUND') {
      const queryType = (error as any).queryType

      console.error(`⚠ PersistedQueryNotFound: ${queryType}`)

      await accountLogToFile(
        account.platformName,
        account.loginID,
        `Error: PersistedQueryNotFound in ${queryType}`,
        'Program'
      )

      Account.update(
        { id: account.id },
        {
          status: STATUS_ACCOUNT.EXIT,
          textLog: `Sbobet is under maintenance and the sha256Hash (query: ${queryType}) has been updated. Please wait for data sync.`,
          currency: null,
          credit: '0',
          cashBalance: '0',
          outstanding: '0',
          givenCredit: '0',
          checkBoxAutoLogin: 0,
          cookie: null,
          host: null,
          socketUrl: null
        }
      )

      port.postMessage({
        type: 'DataUpdateAccount',
        idAccount: account.id
      })

      return
    }

    isAccountActive(account.id) &&
      port.postMessage({
        type: 'LoggedAgain',
        idAccount: account.id
      })
  }
}

const handleDataLeague = async ({ dataSbobet, account }) => {
  if (!isAccountActive(account.id)) return false
  broadcastAccountLog(`Start Handle Data League...`)

  const Sbobet = createModel(PLATFORM.SBOBET, dataCrawlByPlatformSchema)
  const timeStart = new Date().getTime()

  const filteredEvents = dataSbobet.data.events.filter((event) => {
    const tournamentName = event.tournament.tournamentName[0].value.toLowerCase()
    return !tournamentName.includes('e-') && !tournamentName.includes('corners')
  })

  if (!filteredEvents.length) {
    broadcastAccountLog(`Soccer ${gameType}: No data.`)

    return false
  }

  const eventsLength = filteredEvents.length

  for (const event of filteredEvents) {
    if (!isCrawlActive(account) || isCrawlCycleCancelled()) return false

    const tournament = event.tournament
    const tournamentId = tournament.id
    const tournamentName = tournament.tournamentName[0].value

    let leagueSbobetData = LeagueSbobet.findOne({ idLeague: tournamentId }) as LeagueType

    if (!leagueSbobetData) {
      const dataLeagueSbobet = NameLeague.findAll({ platform: 'Sbobet' }) as NameLeagueType[]
      const standardLeagueName = dataLeagueSbobet.find(
        (leagueSbobet) => leagueSbobet.nameLeague === tournamentName
      )

      const newLeague = {
        idLeague: tournamentId,
        nameLeague: tournamentName,
        league: standardLeagueName?.league || tournamentName
      }

      LeagueSbobet.create(newLeague)
      leagueSbobetData = newLeague as LeagueType
    }
    const existingEvent = EventSbobet.findOne({ idEvent: event.id }) as EventSbobetType

    if (existingEvent) {
      const updatedFields: Partial<EventSbobetType> = {}
      const newHomeScore = event.mainMarketEventResult?.extraInfo?.homeScore ?? 0
      const newAwayScore = event.mainMarketEventResult?.extraInfo?.awayScore ?? 0
      const newPeriod = event.mainMarketEventResult?.extraInfo?.period ?? 1
      updatedFields.livetimer = getMatchMinute(
        event.mainMarketEventResult?.extraInfo?.periodStartTime,
        event.mainMarketEventResult?.extraInfo?.period
      )
      if (existingEvent.livehomescore !== newHomeScore) {
        updatedFields.livehomescore = newHomeScore
      }

      if (existingEvent.liveawayscore !== newAwayScore) {
        updatedFields.liveawayscore = newAwayScore
      }

      if (existingEvent.liveperiod !== newPeriod) {
        updatedFields.liveperiod = newPeriod
      }

      const ishtValue = newPeriod === 1 && event.isLive === false ? 'HT' : ''
      if (existingEvent.isht !== ishtValue) {
        updatedFields.isht = ishtValue
      }

      const nameHome = event.homeTeam.teamName.find((n) => n.language === 'EN')?.value ?? ''
      const nameAway = event.awayTeam.teamName.find((n) => n.language === 'EN')?.value ?? ''

      if (existingEvent.nameHome !== nameHome) {
        updatedFields.nameHome = nameHome
      }

      if (existingEvent.nameAway !== nameAway) {
        updatedFields.nameAway = nameAway
      }

      if (existingEvent.nameLeague !== leagueSbobetData?.nameLeague) {
        updatedFields.nameLeague = leagueSbobetData?.nameLeague ?? ''
      }

      if (existingEvent.league !== leagueSbobetData?.league) {
        updatedFields.league = leagueSbobetData?.league ?? ''
      }

      if (Object.keys(updatedFields).length > 0) {
        EventSbobet.update({ idEvent: event.id }, updatedFields)
      }
    } else {
      const leagueSbobet = leagueSbobetData as LeagueType
      const [standardHomeName, standardAwayName] = [
        findStandardTeam({
          nameTeam: event?.homeTeam?.teamName.find((n) => n.language === 'EN')?.value.trim(),
          nameLeague: leagueSbobet.nameLeague,
          platform: 'Sbobet'
        }) as NameTeamType,
        findStandardTeam({
          nameTeam: event?.awayTeam?.teamName.find((n) => n.language === 'EN')?.value.trim(),
          nameLeague: leagueSbobet.nameLeague,
          platform: 'Sbobet'
        }) as NameTeamType
      ]

      const nameHome = event.homeTeam.teamName.find((n) => n.language === 'EN')?.value ?? ''
      const nameAway = event.awayTeam.teamName.find((n) => n.language === 'EN')?.value ?? ''
      const showTime = event.showTime

      const newEvent = {
        idEvent: event.id,
        nameLeague: leagueSbobet.nameLeague ?? '',
        nameHome,
        nameAway,
        league: leagueSbobet.league ?? '',
        home: standardHomeName?.team || nameHome,
        away: standardAwayName?.team || nameAway,
        showTime,
        idLeague: leagueSbobet.idLeague ?? tournamentId,
        liveawayscore: event.mainMarketEventResult?.extraInfo?.awayScore ?? 0,
        livehomescore: event.mainMarketEventResult?.extraInfo?.homeScore ?? 0,
        livetimer: getMatchMinute(
          event.mainMarketEventResult?.extraInfo?.periodStartTime,
          event.mainMarketEventResult?.extraInfo?.period
        ),
        liveHandicapType: event.mainMarketEventResult?.liveHandicapType,
        nonLiveHandicapType: event.mainMarketEventResult?.nonLiveHandicapType,
        awayred: null,
        homered: null,
        liveperiod: event.mainMarketEventResult?.extraInfo?.period ?? 1,
        isht:
          event.mainMarketEventResult?.extraInfo?.period === 1 && event.isLive === false ? 'HT' : ''
      }
      Sbobet.delete({ idEvent: event.id })

      EventSbobet.create(newEvent)
    }
  }

  if (!isCrawlActive(account) || isCrawlCycleCancelled()) return false

  const timeEnd = new Date().getTime()
  const doneLog = `Handle Data League Done. (${eventsLength}, ${timeEnd - timeStart}ms)`
  await accountLogToFile(account.platformName, account.loginID, doneLog, 'Program')

  broadcastAccountLog(doneLog)

  return true
}

const handleDataSbobetEvent = async ({ dataSbobetEvent, account }) => {
  if (!isAccountActive(account.id)) return
  broadcastAccountLog(`Start Handle Data Events...`)

  const timeStart = new Date().getTime()
  const eventsLength = dataSbobetEvent.data.events.length

  for (const event of dataSbobetEvent.data.events) {
    if (!isAccountActive(account.id) || isCrawlCycleCancelled()) return

    if (!checkGameType(account.platformName, gameType as string)) {
      await logAndNotify(port, account, 'GameType changed during crawl, stop processing.')
      return
    }

    const existingEvent = EventSbobet.findOne({ idEvent: event.id }) as EventSbobetType
    if (existingEvent) {
      const updatedFields: Partial<EventSbobetType> = {}
      const scoreResult = Array.isArray(event?.eventResults)
        ? event?.eventResults.find((result) => result.marketGroup?.id === 0)
        : null

      if (scoreResult) {
        const liveHomeScore = scoreResult.liveHomeScore
        const liveAwayScore = scoreResult.liveAwayScore

        const newHomeRedCards = scoreResult.extraInfo?.homeRedCards ?? 0
        const newAwayRedCards = scoreResult.extraInfo?.awayRedCards ?? 0

        if (existingEvent.livehomescore !== liveHomeScore) {
          updatedFields.livehomescore = liveHomeScore
        }

        if (existingEvent.liveawayscore !== liveAwayScore) {
          updatedFields.liveawayscore = liveAwayScore
        }

        if (existingEvent.awayred !== newAwayRedCards) {
          updatedFields.awayred = newAwayRedCards
        }

        if (existingEvent.homered !== newHomeRedCards) {
          updatedFields.homered = newHomeRedCards
        }

        if (Object.keys(updatedFields).length > 0) {
          EventSbobet.update({ idEvent: event.id }, updatedFields)
        }
      }
    }
  }

  if (!isCrawlActive(account) || isCrawlCycleCancelled()) return

  const timeEnd = new Date().getTime()
  const doneLog = `Handle Data Event Done. (${eventsLength}, ${timeEnd - timeStart}ms)`
  await accountLogToFile(account.platformName, account.loginID, doneLog, 'Program')

  broadcastAccountLog(doneLog)
}

const handleDataSbobetOdds = async ({
  dataSbobetEvent,
  account,
  oddsToken,
  authToken,
  proxyAgent
}) => {
  if (!isAccountActive(account.id)) return
  broadcastAccountLog(`Start Handle Data Odds...`)

  const Sbobet = createModel(PLATFORM.SBOBET, dataCrawlByPlatformSchema)
  const records: any[] = []

  const timeStart = new Date().getTime()
  let eventsLength = dataSbobetEvent.data.events.length
  for (const event of dataSbobetEvent.data.events) {
    const timeStart = new Date().getTime()
    eventsLength--

    if (!isCrawlActive(account) || isCrawlCycleCancelled()) return

    const presetFilter = gameType === GAME_TYPES.RUNNING ? 'Live' : 'NonLive'
    const variablesString = encodeURIComponent(
      JSON.stringify({
        query: {
          id: event.id,
          filter: presetFilter,
          marketGroupIds: SBO_CONFIG.MARKET_GROUP_IDS,
          excludeMarketGroupIds: null,
          oddsCategory: 'All',
          priceStyle: 'Malay',
          oddsToken: oddsToken
        }
      })
    )
    const headers = {
      accept: '*/*',
      'accept-language': 'en-US,en;q=0.9,vi;q=0.8',
      authorization: authToken,
      'content-type': 'application/json',
      referer: account.host,
      'sec-ch-ua': '"Chromium";v="136", "Google Chrome";v="136", "Not.A/Brand";v="99"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
      Cookie: account.cookie,
      ...(account.customIP ? { 'X-Forwarded-For': account.customIP } : {})
    }
    const fetchResultUrl = `${new URL(SBO_CONFIG.FETCH_EVENT)}?operationName=OddsQuery&variables=${variablesString}&extensions=${encodeURIComponent(
      JSON.stringify({
        persistedQuery: {
          version: 1,
          sha256Hash: SBO_CONFIG.SHA256_HASH_ODDS_QUERY
        }
      })
    )}`

    const resOddsQuery = await fetch(fetchResultUrl, {
      method: 'GET',
      headers,
      ...(proxyAgent && { agent: proxyAgent })
    })

    await checkCloudflare(resOddsQuery, account)

    const parsedOddsQuery = await parseGraphQLResponse(resOddsQuery, 'OddsQuery')
    if (parsedOddsQuery.error) throw parsedOddsQuery.error
    const dataSbobet = parsedOddsQuery

    if (handleUnauthenticated(dataSbobet, account)) return

    const matchInfo = (await EventSbobet.findOne({
      idEvent: event.id
    })) as any

    if (!matchInfo?.league || !dataSbobet?.data?.eventOdds) continue
    Sbobet.delete({ idEvent: event.id })
    for (const oddsEvent of dataSbobet.data.eventOdds) {
      if (
        !oddsEvent.marketType.includes('Handicap') &&
        !oddsEvent.marketType.includes('OverUnder')
      ) {
        continue
      }

      if (
        oddsEvent.prices?.[0]?.price === undefined ||
        oddsEvent.prices?.[1]?.price === undefined
      ) {
        continue
      }

      let checkField = ''
      if (presetFilter === 'Live') {
        checkField = matchInfo.liveHandicapType
      } else {
        checkField = matchInfo.nonLiveHandicapType
      }

      const oddsOffset =
        gameType === GAME_TYPES.TODAY || gameType === GAME_TYPES.RUNNING ? 0.02 : 0.01

      let hdp_point = 0
      if (checkField === 'Away' && oddsEvent.point < 0) {
        hdp_point = Math.abs(oddsEvent.point)
      } else {
        hdp_point = oddsEvent.point * -1
      }

      const findTicket = Sbobet.findOne({
        altLineId: oddsEvent?.id
      }) as DataCrawlType

      if (findTicket) continue

      const dateObj = new Date(matchInfo.showTime)
      const date = dateObj.toLocaleDateString('en-US', {
        day: '2-digit',
        month: '2-digit'
      })

      const time = dateObj.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      })

      records.push({
        market: MARKET_TYPES.MAIN,

        gameType,
        platform: PLATFORM.SBOBET,
        idLeague: matchInfo?.idLeague ?? '',
        nameLeague: matchInfo?.nameLeague ?? '',
        idEvent: event?.id,
        nameHome: matchInfo?.nameHome,
        nameAway: matchInfo?.nameAway,
        number: oddsEvent.marketType.includes('FH') ? 1 : 0,
        altLineId: oddsEvent.id,
        hdp_point: oddsEvent.marketType.includes('Handicap') ? hdp_point : Math.abs(hdp_point),
        home_over:
          Number(oddsEvent.prices[0].price) == -1
            ? Number(oddsEvent.prices[0].price) * -1 - oddsOffset
            : Number(oddsEvent.prices[0].price) - oddsOffset,
        away_under:
          Number(oddsEvent.prices[1].price) == -1
            ? Number(oddsEvent.prices[1].price) * -1 - oddsOffset
            : Number(oddsEvent.prices[1].price) - oddsOffset,
        date,
        time,
        redCard:
          gameType == GAME_TYPES.RUNNING
            ? `${matchInfo?.homered ?? 0}-${matchInfo?.awayred ?? 0}`
            : null,
        score:
          gameType == GAME_TYPES.RUNNING
            ? `${matchInfo?.livehomescore ?? 0}-${matchInfo?.liveawayscore ?? 0}`
            : null,
        stat: matchInfo.livetimer ?? '',
        typeOdd: oddsEvent.marketType.includes('Handicap') ? SPREAD : TOTAL,
        type: oddsEvent.marketType.includes('Handicap') ? 'HDP' : 'OU',
        bettype: oddsEvent.isLive ? 1 : 0,
        HDP: CONVERT_HDP[toPositiveNumber(Math.abs(oddsEvent.point))],
        specialOdd: SBO_CONFIG_TYPE_ODD[oddsEvent.marketType],
        league: matchInfo.league,
        home: matchInfo.home,
        away: matchInfo.away
      })
      insertRecords(records, Sbobet, account)
    }

    port.postMessage({
      type: 'CrawlDone',
      platformName: PLATFORM.SBOBET
    })

    const timeEnd = new Date().getTime()
    broadcastAccountLog(`Handle Data Odds Event Done. (${eventsLength}, ${timeEnd - timeStart}ms)`)
  }

  if (!isCrawlActive(account) || isCrawlCycleCancelled()) return

  const timeEnd = new Date().getTime()
  const doneLog = `Handle Data Odds Event Done All. (${dataSbobetEvent.data.events.length}, ${timeEnd - timeStart}ms)`
  await accountLogToFile(account.platformName, account.loginID, doneLog, 'Program')

  broadcastAccountLog(doneLog)
}
