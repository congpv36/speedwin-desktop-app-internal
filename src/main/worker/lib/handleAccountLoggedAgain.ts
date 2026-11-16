import { Account, PlatformUrl } from '@db/model'

import { AccountType, PlatformUrlType } from '@shared/common/types'

export function handleAccountLoggedAgain(accountId: string) {
  const account = Account.findOne({ id: accountId, statusDelete: 0 }) as AccountType
  if (account) {
    const platformURL = PlatformUrl.findAll({
      platformName: account.platformName
    }) as PlatformUrlType[]

    const nextUrl =
      account.checkBoxLockURL == 0 ? getNextUrl(account.loginURL, platformURL) : account.loginURL

    Account.update(
      { id: account.id },
      {
        loginURL: nextUrl,
        textLog: 'Logged Again ...',
        currency: null,
        credit: '0',
        cashBalance: '0',
        outstanding: '0',
        givenCredit: '0',
        cookie: null,
        host: null,
        socketUrl: null
      }
    )
  }
}

const getNextUrl = (loginURL: string, platformURL: PlatformUrlType[]) => {
  const index = platformURL.findIndex((item) => item.url === loginURL)

  const nextIndex = (index + 1) % platformURL.length

  return platformURL[nextIndex].url
}
