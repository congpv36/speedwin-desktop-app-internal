/* eslint-disable no-constant-condition */
import crypto from 'crypto'
import { setTimeout as delay } from 'timers/promises'
import { parentPort } from 'worker_threads'

import { Account, clearTable, RecordData, Setting } from '@db/model'
import { SettingSchemaType } from '@db/schema/setting'
import { HttpsProxyAgent } from 'https-proxy-agent'
import WebSocket from 'ws'

import { GAME_TYPES, MARKET_TYPES } from '@shared/common/constants'
import { AccountType } from '@shared/common/types'
import { STATUS_ACCOUNT, STATUS_LOGIN } from '@shared/main/constants'

import { accountLogToFile } from '@/worker/lib/accountLogToFile'
import { isAccountActive } from '@/worker/lib/checkAccount'
import { logAndNotify } from '@/worker/lib/exitAccountWithLog'
import {
  getLeagueFilterBlockMessage,
  watchLeagueFilterChange
} from '@/worker/lib/filterRecordsByMarket'
import { isProxyConfigValid } from '@/worker/lib/isProxyConfigValid'
import { PLATFORM } from '@/worker/platform/platform.config'
import { getBalanceViva88bet } from '@/worker/platform/Viva88/actions/getBalance'
import { gameTypeMapViva88 } from '@/worker/platform/Viva88/common/constants'

const PING_INTERVAL = 6000

let pingIntervalId: NodeJS.Timeout | null = null
let ws: WebSocket
let gameType: string | null = null

const port = parentPort
if (!port) throw new Error('IllegalState')

watchLeagueFilterChange(() => {
  clearTable(PLATFORM.VIVA88BET)
  port.postMessage({ type: 'CrawlDone', platformName: PLATFORM.VIVA88BET })
  if (ws?.readyState === WebSocket.CONNECTING) {
    const connectingWs = ws
    connectingWs.once('open', () => connectingWs.close())
    return
  }
  ws?.close()
})

port.on('message', (account: AccountType) => {
  startTimer(account)
  handleCrawlData(account)
})

const findActiveAccount = (id: string) =>
  Account.findOne({
    id,
    status: STATUS_ACCOUNT.LOGOUT,
    statusLogin: STATUS_LOGIN.SUCCESS,
    statusDelete: 0
  }) as AccountType

const notifyAccountUpdate = (id: string, fields: RecordData) =>
  isAccountActive(id) &&
  port.postMessage({ type: 'DataUpdateAccount', data: Account.update({ id }, fields) })

const notifyLoggedAgain = (account: AccountType) =>
  isAccountActive(account.id) && port.postMessage({ type: 'LoggedAgain', data: account })

const handleCrawlData = async (account: AccountType) => {
  while (true) {
    const settings = Setting.findAll() as SettingSchemaType[]
    if (!settings.length) {
      await delay(1000)
      continue
    }

    gameType = settings[0].gameType
    if (!gameType || gameType == GAME_TYPES.NONE) {
      await delay(1000)
      continue
    }

    const checkAccount = findActiveAccount(account.id)
    if (!checkAccount) process.exit(0)

    if (checkAccount.typeCrawl !== gameType) {
      await accountLogToFile(
        checkAccount.platformName,
        checkAccount.loginID,
        `GameType changed, refresh to sync.`,
        'Program'
      )

      notifyAccountUpdate(checkAccount.id, {
        status: 'Exit',
        textLog: 'GameType changed, check box refresh to sync.'
      })
      await delay(1000)
      continue
    }

    const leagueFilterBlockMessage = getLeagueFilterBlockMessage([
      MARKET_TYPES.MAIN,
      MARKET_TYPES.BOOKING
    ])
    if (leagueFilterBlockMessage) {
      await logAndNotify(port, checkAccount, leagueFilterBlockMessage)
      clearTable(PLATFORM.VIVA88BET)
      port.postMessage({ type: 'CrawlDone', platformName: PLATFORM.VIVA88BET })
      await delay(2000)
      continue
    }

    initializeWebSocket(checkAccount)
    return
  }
}

async function initializeWebSocket(account: AccountType) {
  if (ws) {
    ws.terminate()
    await delay(2000)
  }

  const socketUrl = account.socketUrl
  const { searchParams } = new URL(socketUrl)
  const gid = searchParams.get('gid')
  const token = searchParams.get('token')
  const id = searchParams.get('id')
  const rid = searchParams.get('rid')

  const { status, data } = isProxyConfigValid(account)
  const { newIpAddress, newPort, newUsername, newPassword } = data

  const proxyUrl =
    status && account.proxyScope !== 'None'
      ? `http://${newUsername}:${newPassword}@${newIpAddress}:${newPort}`
      : undefined
  const proxyAgent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined

  ws = new WebSocket(socketUrl, {
    agent: proxyAgent,
    headers: {
      Host: 'agnj3.viva88.net',
      Connection: 'Upgrade',
      Pragma: 'no-cache',
      'Cache-Control': 'no-cache',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
      Upgrade: 'websocket',
      Origin: 'https://d.viva88.net',
      'Sec-WebSocket-Version': 13,
      'Accept-Encoding': 'gzip, deflate, br, zstd',
      'Accept-Language': 'en-US,en;q=0.9,ko;q=0.8,vi;q=0.7',
      'Sec-WebSocket-Key': `${crypto.randomBytes(16).toString('base64')}`,
      'Sec-WebSocket-Extensions': 'permessage-deflate; client_max_window_bits',
      ...(account.customIP ? { 'X-Forwarded-For': account.customIP } : {})
    }
  })

  ws.on('open', () => {
    if (pingIntervalId) {
      clearInterval(pingIntervalId)
    }
    pingIntervalId = setInterval(() => {
      sendPing(account)
      port?.postMessage({
        type: 'CrawlDone',
        platformName: PLATFORM.VIVA88BET
      })
    }, PING_INTERVAL)

    const init =
      42 +
      JSON.stringify([
        'init',
        {
          gid,
          token,
          id,
          rid,
          v: 2
        }
      ])

    ws.send(init)

    const marketid: string = gameTypeMapViva88[account.typeCrawl] //(E-early;T-today;L-live)
    const sub =
      42 +
      JSON.stringify([
        'subscribe',
        [
          [
            'odds',
            [
              {
                id: 'c3',
                rev: null,
                sorting: 't',
                condition: {
                  sporttype: 1,
                  marketid,
                  no_stream: true,
                  bettype: [1, 3, 7, 8]
                }
              }
            ]
          ]
        ]
      ])

    ws.send(sub)
  })

  ws.on('message', async (message) => {
    if (!isAccountActive(account.id)) {
      ws.close()
      process.exit(0)
    }

    const data = message.toString()
    let dataLength = 0

    const dataAccount = findActiveAccount(account.id)
    if (!dataAccount) {
      ws.close()
      process.exit(0)
    }

    if (getLeagueFilterBlockMessage([MARKET_TYPES.MAIN, MARKET_TYPES.BOOKING])) {
      ws?.close()
      return
    }

    if (data.startsWith('42')) {
      if (data.includes('disconnectReason')) {
        await accountLogToFile(
          account.platformName,
          account.loginID,
          `Logged Again : ${data}`,
          'Program'
        )

        notifyLoggedAgain(account)

        ws.close()
        process.exit(0)
      }
      if (data.includes('42["err","A002"]')) {
        await accountLogToFile(
          account.platformName,
          account.loginID,
          `Login Status:(ERROR)-Failed to connect to Socket.(${data})`,
          'Program'
        )

        notifyLoggedAgain(account)

        ws.close()
        process.exit(0)
      }
      const [type, message, content] = JSON.parse(data.substring(2))
      if (type === 'm' && message && content) {
        dataLength = content.length
      }
      notifyAccountUpdate(account.id, {
        status: STATUS_ACCOUNT.LOGOUT,
        statusLogin: STATUS_LOGIN.SUCCESS,
        textLog: `Data Received: ${dataLength} / Soccer ${gameType}`
      })

      await accountLogToFile(
        account.platformName,
        account.loginID,
        `Data Received: ${dataLength} / Soccer ${gameType}`,
        'Program'
      )
      const settingInfo = Setting.findAll() as SettingSchemaType[]
      if (settingInfo[0].gameType === gameType) {
        isAccountActive(account.id) &&
          port?.postMessage({
            type: 'DataViva88',
            data
          }) &&
          port?.postMessage({
            type: 'CrawlDone',
            platformName: PLATFORM.VIVA88BET
          })
      }
    }
  })

  ws.on('error', (error) => {
    console.error('WebSocket error:', error)
  })

  ws.on('close', async () => {
    const checkAccount = findActiveAccount(account.id)
    if (!checkAccount) process.exit(0)

    await accountLogToFile(
      checkAccount.platformName,
      checkAccount.loginID,
      `WebSocket connection closed. WebSocket.CLOSED [${gameType}]`,
      'Program'
    )

    if (pingIntervalId) {
      clearInterval(pingIntervalId)
      pingIntervalId = null
    }
    await delay(2000)
    handleCrawlData(checkAccount)
    return
  })
}

async function sendPing(account: AccountType) {
  const { ErrorCode, Message, credit, cashBalance, outstanding, givenCredit, currency } =
    await getBalanceViva88bet(account)

  if (ErrorCode !== 0) {
    await accountLogToFile(account.platformName, account.loginID, `${Message}`, 'Program')

    const dataAccount = findActiveAccount(account.id)
    if (!dataAccount) {
      ws.close()
      process.exit(0)
    }

    notifyLoggedAgain(account)
    ws.close()
    process.exit(0)
  }

  const checkAccount = findActiveAccount(account.id)
  if (!checkAccount) {
    ws.close()
    process.exit(0)
  }

  const settingInfo = Setting.findAll() as SettingSchemaType[]
  if (gameType !== settingInfo[0].gameType || checkAccount.typeCrawl !== gameType) {
    if (pingIntervalId) {
      clearInterval(pingIntervalId)
    }
    clearTable(PLATFORM.VIVA88BET)
    ws.close()

    return
  }

  notifyAccountUpdate(account.id, { credit, cashBalance, outstanding, givenCredit, currency })

  if (ws.readyState === WebSocket.OPEN) {
    ws.send('2')
  }
}

async function startTimer(account: AccountType) {
  const min = 2 * 60 // 120 phút
  const max = 3 * 60 // 180 phút

  // random integer từ 120 đến 180 (bao gồm cả 180)
  const randomMinutes = Math.floor(Math.random() * (max - min + 1)) + min
  const ms = randomMinutes * 60 * 1000

  console.log(`Timer started, se log sau ${randomMinutes} minute`)
  await delay(ms)

  notifyLoggedAgain(account)

  process.exit(0)
}
