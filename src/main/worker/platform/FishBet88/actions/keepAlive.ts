import { MessagePort } from 'worker_threads'

import { Account } from '@db/model'

import { AccountType } from '@shared/common/types'
import { STATUS_LOGIN } from '@shared/main/constants'

import { accountLogToFile } from '@/worker/lib/accountLogToFile'
import { isAccountActive } from '@/worker/lib/checkAccount'
import { exitAccountWithLog, updateAccountAndNotify } from '@/worker/lib/exitAccountWithLog'
import { findActiveAccount } from '@/worker/lib/findActiveAccount'
import { getBalanceFishBet88 } from '@/worker/platform/FishBet88/actions/getBalance'

// Transient network errors are tolerated a few times before dropping the session.
const MAX_CONSECUTIVE_NETWORK_ERRORS = 3
const networkErrorCount = new Map<string, number>()

/**
 * Same flow as the other platforms: relogin when auto login is on, otherwise exit the account.
 * The main process (LoggedAgain) resets the account and puts it back in the login queue.
 */
export const triggerReloginFishBet88 = async (
  port: MessagePort,
  account: AccountType,
  message: string
) => {
  await accountLogToFile(account.platformName, account.loginID, message, 'Program')

  const dataAccount = findActiveAccount(account.id)
  if (!dataAccount) return

  if (dataAccount.checkBoxAutoLogin == 1) {
    updateAccountAndNotify(
      port,
      account.id,
      { statusLogin: STATUS_LOGIN.FAIL, textLog: 'Logged Again ...', token: null },
      'LoggedAgain'
    )
  } else {
    exitAccountWithLog(port, account.id, message)
  }
}

/**
 * Polls GetBalance with the saved AccessToken (the website does the same every 10s),
 * which refreshes the credit and keeps the session alive.
 * Returns false when the session can't be used (inactive, balance failed or relogin triggered).
 */
export const keepAliveFishBet88 = async (
  port: MessagePort,
  account: AccountType
): Promise<boolean> => {
  const { ErrorCode, Message, credit } = await getBalanceFishBet88(account)

  if (ErrorCode === 0) {
    networkErrorCount.delete(account.id)
    if (!isAccountActive(account.id)) return false

    Account.update({ id: account.id }, { credit })
    port.postMessage({ type: 'DataUpdateAccount', idAccount: account.id })
    return true
  }

  if (ErrorCode === -1) {
    const count = (networkErrorCount.get(account.id) ?? 0) + 1
    networkErrorCount.set(account.id, count)
    if (count < MAX_CONSECUTIVE_NETWORK_ERRORS) return false
  }

  networkErrorCount.delete(account.id)
  await triggerReloginFishBet88(port, account, `Get balance failed: ${Message}`)
  return false
}
