import { MessagePort, parentPort } from 'worker_threads'

import { Account, Setting } from '@db/model'
import { SettingSchemaType } from '@db/schema/setting'

import { AccountType } from '@shared/common/types'
import { STATUS_ACCOUNT, STATUS_LOGIN } from '@shared/main/constants'

import { accountLogToFile, flushLogQueue } from '@/worker/lib/accountLogToFile'
import { exitWithLog } from '@/worker/lib/exitWithLog'
import { isProxyConfigValid } from '@/worker/lib/isProxyConfigValid'
import { updateAccountStatus } from '@/worker/lib/updateAccountStatus'
import { getBalanceFishBet88 } from '@/worker/platform/FishBet88/actions/getBalance'
import {
  checkMaintenanceFishBet88,
  getCaptchaImageFishBet88,
  getLoginModelFishBet88
} from '@/worker/platform/FishBet88/actions/getCaptcha'
import { loginFishBet88 } from '@/worker/platform/FishBet88/actions/login'
import {
  LOGIN_CODE_FISHBET88,
  LoginAccount_FishBet88
} from '@/worker/platform/FishBet88/common/types'
import { buildProxyAgent, ProxyAgent_FishBet88 } from '@/worker/platform/FishBet88/helper'
import { recognizeCaptcha } from '@/worker/platform/FishBet88/helper/captchaSolver'

const port = parentPort
if (!port) throw new Error('IllegalState')

/**
 * Every attempt uses a brand-new captcha (each login token is bound to one image).
 * The solver is ~100% accurate on the current format, so repeated rejections mean something changed.
 */
const MAX_CAPTCHA_ATTEMPTS = 5

port.on('message', async ({ account }: { account: AccountType }) => {
  try {
    await loginToFishBet88(port, account)
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error('Error login To FishBet88:', errorMessage)

    await exitWithLog(port, account, `Login error: ${errorMessage}`)
  }
})

/** Fetches a new login token + captcha image and reads the captcha with the template solver. */
async function solveCaptcha(account: AccountType, proxyAgent: ProxyAgent_FishBet88) {
  const captchaToken = await getLoginModelFishBet88(account, proxyAgent)
  const image = await getCaptchaImageFishBet88(account, captchaToken, proxyAgent)

  let captcha: string | null = null
  let failReason = 'unknown captcha format'
  try {
    captcha = recognizeCaptcha(image)
  } catch (error) {
    failReason = error instanceof Error ? error.message : String(error)
  }

  if (!captcha) {
    // Not the known format: retrying won't help.
    throw new Error(`Unable to read captcha automatically (${failReason}).`)
  }

  await accountLogToFile(
    account.platformName,
    account.loginID,
    `Captcha auto-solved: ${captcha}`,
    'Program'
  )
  return { captcha, captchaToken }
}

async function loginToFishBet88(port: MessagePort, account: AccountType) {
  if (!Account.findOne({ id: account.id })) {
    throw new Error('Account not found')
  }

  await updateAccountStatus(port, account, 'Checking Login Info...')

  const { status } = isProxyConfigValid(account)
  if (!status) {
    throw new Error('Invalid proxy address format – unable to determine valid URI.')
  }

  // Every login is a brand-new session: drop the previous AccessToken so it is never reused.
  Account.update({ id: account.id }, { token: '' })

  const proxyAgent = buildProxyAgent(account)

  await updateAccountStatus(port, account, 'Checking system status...')
  const maintenanceMessage = await checkMaintenanceFishBet88(account, proxyAgent)
  if (maintenanceMessage) {
    throw new Error(maintenanceMessage)
  }

  for (let attempt = 1; attempt <= MAX_CAPTCHA_ATTEMPTS; attempt++) {
    await updateAccountStatus(
      port,
      account,
      `Solving captcha (${attempt}/${MAX_CAPTCHA_ATTEMPTS})...`
    )
    const { captcha, captchaToken } = await solveCaptcha(account, proxyAgent)

    await updateAccountStatus(port, account, 'Sending login request...')
    const result = await loginFishBet88(account, { captcha, captchaToken }, proxyAgent)

    if (result.code === LOGIN_CODE_FISHBET88.CAPTCHA_INVALID) continue

    if (result.code === LOGIN_CODE_FISHBET88.SUCCESS) {
      return handleLoginSuccess(port, account, result.accessToken, result.account)
    }

    throw new Error(result.message)
  }

  throw new Error(`Captcha was rejected ${MAX_CAPTCHA_ATTEMPTS} times`)
}

async function handleLoginSuccess(
  port: MessagePort,
  account: AccountType,
  accessToken: string,
  loginAccount: LoginAccount_FishBet88 | null
) {
  const accountWithToken = Account.update(
    { id: account.id },
    { token: accessToken, ...(loginAccount?.Id ? { parent_id: String(loginAccount.Id) } : {}) }
  ) as AccountType

  await updateAccountStatus(port, account, 'Login successful. Fetching account balance...')
  const { ErrorCode, Message, credit } = await getBalanceFishBet88(accountWithToken)

  if (ErrorCode != 0 || Number.isNaN(Number(credit))) {
    throw new Error(Message)
  }

  const creditInfo: Record<string, string> = loginAccount
    ? {
        cashBalance: '0',
        outstanding: String(loginAccount.UsedCredit ?? 0),
        givenCredit: String(loginAccount.CreditLimit ?? credit),
        currency: loginAccount.Currency ?? ''
      }
    : {}

  const setting = Setting.findAll()[0] as SettingSchemaType
  port.postMessage({
    type: 'DataUpdateAccount',
    data: Account.update(
      { id: account.id },
      {
        checkBoxBet: 1,
        checkBoxRefresh: 1,
        checkBoxAutoLogin: 1,
        typeCrawl: setting.gameType,
        ...creditInfo,
        credit,
        status: STATUS_ACCOUNT.LOGOUT,
        statusLogin: STATUS_LOGIN.SUCCESS,
        textLog: `Login ${account.loginID} successfully!`
      }
    )
  })
  await accountLogToFile(
    account.platformName,
    account.loginID,
    `Login Status: Login ${account.loginID} successfully!`,
    'Program'
  )
  await flushLogQueue(account.platformName, account.loginID, 'Program')

  process.exit(0)
}
