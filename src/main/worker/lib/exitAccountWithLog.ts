import { Account, RecordData } from '@db/model'

import { STATUS_ACCOUNT } from '@shared/main/constants'

import { isAccountActive } from './checkAccount'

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
