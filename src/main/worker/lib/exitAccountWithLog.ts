import { MessagePort } from 'worker_threads'

import { Account, RecordData } from '@db/model'

import { AccountType } from '@shared/common/types'
import { STATUS_ACCOUNT, STATUS_LOGIN } from '@shared/main/constants'

import { isAccountActive } from './checkAccount'

type IsActiveFn = (id: string) => boolean
type LogAndNotifyOptions = {
  fields?: RecordData
  messageType?: string
  isActiveFn?: IsActiveFn
  strictMatch?: { orderID: number; platformName: string }
}

/** Returns true when the account was still active and has been updated + notified. */
export const updateAccountAndNotify = (
  port,
  id: string,
  fields: RecordData,
  messageType: string = 'DataUpdateAccount'
): boolean => {
  if (!isAccountActive(id) || !Account.update({ id }, fields)) return false

  port.postMessage({ type: messageType, idAccount: id })
  return true
}

export const exitAccountWithLog = (port, id: string, textLog: string) =>
  updateAccountAndNotify(port, id, { status: STATUS_ACCOUNT.EXIT, textLog })

export const logAndNotify = async (
  port: MessagePort,
  account: AccountType,
  message: string,
  options: LogAndNotifyOptions = {}
): Promise<boolean> => {
  const {
    fields,
    messageType = 'DataUpdateAccount',
    isActiveFn = isAccountActive,
    strictMatch
  } = options

  // await accountLogToFile(account.platformName, account.loginID, message, 'Program')

  if (!isActiveFn(account.id)) return false

  const query: RecordData = strictMatch
    ? {
        id: account.id,
        orderID: strictMatch.orderID,
        status: STATUS_ACCOUNT.LOGOUT,
        statusLogin: STATUS_LOGIN.SUCCESS,
        platformName: strictMatch.platformName
      }
    : { id: account.id }

  const updated = Account.update(query, { textLog: message, ...fields })
  if (!updated) return false

  port.postMessage({ type: messageType, idAccount: account.id })
  return true
}
