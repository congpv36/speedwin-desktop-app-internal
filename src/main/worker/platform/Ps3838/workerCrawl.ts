/* eslint-disable no-constant-condition */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { setTimeout } from 'timers/promises'
import { parentPort } from 'worker_threads'

import { Account, clearTable, createModel, RecordData, Setting } from '@db/model'
import dataCrawlByPlatformSchema from '@db/schema/dataCrawlByPlatform'
import { SettingSchemaType } from '@db/schema/setting'
import { HttpsProxyAgent } from 'https-proxy-agent'
import fetch from 'node-fetch'

import {
  FH,
  FT,
  GAME_TYPES,
  HDP_FH,
  HDP_FT,
  OU_FH,
  OU_FT,
  SPREAD,
  TOTAL
} from '@shared/common/constants'
import { CONVERT_HDP } from '@shared/common/constants'
import { AccountType, NameTeamType } from '@shared/common/types'
import { OPTIONS_PROXY, STATUS_ACCOUNT, STATUS_LOGIN } from '@shared/main/constants'

import { accountLogToFile } from '@/worker/lib/accountLogToFile'
import { isAccountActive } from '@/worker/lib/checkAccount'
import { checkGameType } from '@/worker/lib/checkGameType'
import { findStandardTeam } from '@/worker/lib/findStandardTeam'
import { formatName } from '@/worker/lib/formatName'
import { insertRecords } from '@/worker/lib/insertRecords'
import { isProxyConfigValid } from '@/worker/lib/isProxyConfigValid'
import { logTime } from '@/worker/lib/logTime'
import { systemLogToFile } from '@/worker/lib/systemLogToFile'
import { toPositiveNumber } from '@/worker/lib/toPositiveNumber'
import { PLATFORM } from '@/worker/platform/platform.config'
import { getBalancePs3838 } from '@/worker/platform/Ps3838/actions/getBalance'
import {
  buildHeadersBalancePs3838,
  buildHeadersPs3838,
  gameTypeMapPs3838
} from '@/worker/platform/Ps3838/common/contants'
import { buildPlatformUrl, buildTokenHeaders, parseTokens } from '@/worker/platform/Ps3838/helper'

// Raw odds array indices are fixed by the Ps3838 API response shape.
const HDP_INDICES = { hdp: 1, homeOver: 3, awayUnder: 4, altLineId: 7, specialOdd: 8 }
const OU_INDICES = { hdp: 1, homeOver: 2, awayUnder: 3, altLineId: 4, specialOdd: 5 }

const ODD_CONFIGS = [
  {
    path: ['0', '0'],
    number: FT,
    type: 'HDP',
    typeOdd: SPREAD,
    betType: HDP_FT,
    indices: HDP_INDICES,
    hasZeroGuard: true
  },
  {
    path: ['0', '1'],
    number: FT,
    type: 'OU',
    typeOdd: TOTAL,
    betType: OU_FT,
    indices: OU_INDICES,
    hasZeroGuard: true
  },
  {
    path: ['1', '0'],
    number: FH,
    type: 'HDP',
    typeOdd: SPREAD,
    betType: HDP_FH,
    indices: HDP_INDICES,
    hasZeroGuard: false
  },
  {
    path: ['1', '1'],
    number: FH,
    type: 'OU',
    typeOdd: TOTAL,
    betType: OU_FH,
    indices: OU_INDICES,
    hasZeroGuard: false
  }
] as const

let gameType: string | null = null

const port = parentPort
if (!port) throw new Error('IllegalState')

port.on('message', async (action: string) => {
  if (action == 'Start') {
    try {
      await handleCrawlData()
    } catch (error) {
      await systemLogToFile(`Error Handle Crawl Data Ps3838: ${JSON.stringify(error)}`, 'Error')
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
      platformName: PLATFORM.PS3838,
      statusDelete: 0
    },
    { textLog }
  )
  port.postMessage({ type: 'LogHandleDataPs3838' })
}

const handleCrawlData = async () => {
  while (true) {
    const listAccount = Account.findAll({
      platformName: PLATFORM.PS3838,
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
const fnCrawlData = async (account: AccountType) => {
  const settings = Setting.findAll() as SettingSchemaType[]
  if (!settings.length) return

  gameType = settings[0].gameType

  if (!isAccountActive(account.id)) return
  broadcastAccountLog(`Get Soccer ${gameType}...`)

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

  const { ErrorCode, Message, cashBalance, outstanding, givenCredit, credit, currency } =
    await getBalancePs3838(account)

  if (ErrorCode == 106 || ErrorCode == 107 || ErrorCode == -1 || ErrorCode == -2) {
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

  updateAccountAndNotify(account.id, { cashBalance, outstanding, givenCredit, credit, currency })

  try {
    const tokens = parseTokens(account.token)
    const resKeepAlive = await fetch(buildPlatformUrl(account, 'KEEP_ALIVE'), {
      method: 'GET',
      headers: {
        ...buildHeadersBalancePs3838(account, account.vHucode),
        ...buildTokenHeaders(tokens),
        Cookie: account.cookie
      },
      ...(proxyAgent && { agent: proxyAgent })
    })

    const vHucode = resKeepAlive.headers.get('v-hucode')

    if (!vHucode) {
      throw new Error('V-hucode not found')
    }

    const mk: number = gameTypeMapPs3838[gameType] //(0-Early;1-Today;2-Live)

    await accountLogToFile(
      account.platformName,
      account.loginID,
      `Get Soccer ${gameType}...`,
      'Program'
    )

    const url = `${account.loginURL}sports-service/sv/odds/events?mk=${mk}&sp=29&ot=4&btg=1&o=1&lg=&ev=&d=&l=100&v=0&me=0&more=false&c=MY&tm=0&g=QQ%3D%3D&pa=0&cl=100&_g=0&wm=dz&_=${Date.now()}&locale=en_US`
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        ...buildHeadersPs3838(account, vHucode),
        ...buildTokenHeaders(tokens),
        'x-app-data':
          'dpAOW=q9pmurY_jhI_X;pctag=dc821180-c6c2-4fe5-adaa-5fd0e6fcce72;directusToken=TwEdnphtyxsfMpXoJkCkWaPsL2KJJ3lo;PCTR=1947977955312;BrowserSessionId=d4f68c87-aaba-4d2c-a108-403d6a0331ea;_og=QQ%3D%3D;_ulp=aEJSR05ZdTBuUjZxYldBTUhPQm0wZzFPcXdVbnd5dnhDZ3cwa040QUtlKzc1eHpJMlJOYUx3TG5FZitRcGdrcWJmbk5GWkltSDNQWEJPVkVDR0Npd3c9PXwyOTA2N2ZjNTRkNTk0ZDZlMWEzMzQzOTNiMjkxNDMyMA%3D%3D;custid=id%3DBCB3700234%26login%3D202609232059%26roundTrip%3D202609232059%26hash%3D09ED7967BCBEEBF58E94F9A79D74C272;_userDefaultView=COMPACT;__prefs=W251bGwsNCwxLDAsMSxudWxsLGZhbHNlLDAuMDAwMCxmYWxzZSx0cnVlLCJBTEwiLC0xLG51bGwsdHJ1ZSx0cnVlLGZhbHNlLGZhbHNlLG51bGwsbnVsbCx0cnVlLCJTTUFMTCIsMSx0cnVlXQ%3D%3D;lang=en_US',
        Cookie: account.cookie
      },
      ...(proxyAgent && { agent: proxyAgent })
    })

    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      const text = await res.text()
      console.error(`${logTime()}Response is not JSON:`, text)
      throw new Error('Received non-JSON response')
    }

    const resData = await res.json()

    let dataPs3838: any
    if (mk === 0 || mk === 1) {
      dataPs3838 = resData.n[0][2]
    } else if (mk === 2) {
      dataPs3838 = resData.l[0][2]
    }

    if (!dataPs3838.length) {
      await accountLogToFile(
        account.platformName,
        account.loginID,
        `Soccer ${gameType}: No data.`,
        'Program'
      )
      if (isAccountActive(account.id)) {
        broadcastAccountLog(`Soccer ${gameType}: No data.`)
      }
      clearTable(PLATFORM.PS3838)

      port.postMessage({
        type: 'CrawlDone',
        platformName: PLATFORM.PS3838
      })
      return
    }

    await handleData({ dataPs3838, account })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('Error Crawl Data Ps3838:', message)

    await accountLogToFile(
      account.platformName,
      account.loginID,
      `Error Crawl Data Ps3838: ${message}`,
      'Program'
    )

    isAccountActive(account.id) &&
      port.postMessage({
        type: 'LoggedAgain',
        idAccount: account.id
      })
  }
}

const handleData = async ({ dataPs3838, account }) => {
  clearTable(PLATFORM.PS3838)

  if (!gameType || gameType === GAME_TYPES.NONE) return
  const Ps3838 = createModel(PLATFORM.PS3838, dataCrawlByPlatformSchema)

  const timeStart = new Date().getTime()
  const records: any[] = []
  const eventsLength = dataPs3838.length

  for (const league of dataPs3838) {
    if (!isCrawlActive(account)) return

    const [id, name, events] = league

    const hasCorners = name.toLowerCase().includes('corners')
    if (hasCorners) continue

    for (const event of events) {
      if (!isCrawlActive(account)) return

      const idEvent = event[0]
      const home = event[1].trim()
      const away = event[2].trim()

      const dateEvent = new Date(event[4])

      const date = dateEvent.toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit'
      })

      const time = dateEvent.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit'
      })

      const standardHomeName = findStandardTeam({
        nameTeam: formatName(home),
        nameLeague: formatName(name),
        platform: PLATFORM.PS3838
      }) as NameTeamType

      const standardAwayName = findStandardTeam({
        nameTeam: formatName(away),
        nameLeague: formatName(name),
        platform: PLATFORM.PS3838
      }) as NameTeamType

      const hasValidData = event[9] && event[10] && event[16]

      const score = hasValidData ? `${event[9][0]}-${event[9][1]}` : null
      const redCard = hasValidData ? `${event[10][0]}-${event[10][1]}` : null
      const stat = hasValidData ? `${event[16] || ''} ${event[15] || ''}`.trim() : null

      if (gameType == GAME_TYPES.RUNNING && !score && !redCard && !stat) continue

      for (const config of ODD_CONFIGS) {
        const periods = event[8]?.[config.path[0]]?.[config.path[1]]
        if (!periods?.length) continue

        if (!isCrawlActive(account)) return

        const { hdp, homeOver, awayUnder, altLineId, specialOdd } = config.indices

        for (const period of periods) {
          if (!isCrawlActive(account)) return
          if (config.hasZeroGuard && (+period[homeOver] == 0 || +period[awayUnder] == 0)) continue

          records.push({
            gameType,
            platform: PLATFORM.PS3838,
            idLeague: id,
            nameLeague: name,
            idEvent,
            nameHome: home,
            nameAway: away,
            number: config.number,
            date,
            time,
            score,
            redCard,
            stat,
            type: config.type,
            altLineId: period[altLineId],
            hdp_point: period[hdp],
            home_over: +period[homeOver],
            away_under: +period[awayUnder],
            typeOdd: config.typeOdd,
            league: standardHomeName?.league || name,
            home: standardHomeName?.team || home,
            away: standardAwayName?.team || away,
            specialOdd: period[specialOdd],
            betType: config.betType,
            HDP: CONVERT_HDP[toPositiveNumber(period[hdp])]
          })

          insertRecords(records, Ps3838)
        }
      }

      if (!isCrawlActive(account)) return
    }
  }

  if (records.length > 0) {
    insertRecords(records, Ps3838)
  }

  if (!isCrawlActive(account)) return

  port.postMessage({
    type: 'CrawlDone',
    platformName: PLATFORM.PS3838
  })
  const timeEnd = new Date().getTime()
  await accountLogToFile(
    account.platformName,
    account.loginID,
    `Handle Data Event Done All. (${eventsLength}, ${timeEnd - timeStart}ms)`,
    'Program'
  )

  if (!isAccountActive(account.id)) return
  broadcastAccountLog(`Handle Data Event Done All. (${eventsLength}, ${timeEnd - timeStart}ms)`)
}
