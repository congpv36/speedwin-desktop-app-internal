import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { twMerge } from 'tailwind-merge'

import CheckboxField from '@renderer/components/SportsBook/CheckboxField'
import AccountInfo from '@renderer/components/SportsBook/DetailSportsBook/AccountPlatform/AccountInfo'
import DeleteAccount from '@renderer/components/SportsBook/DetailSportsBook/AccountPlatform/DeleteAccount'
import OptionsUrl from '@renderer/components/SportsBook/DetailSportsBook/AccountPlatform/OptionsUrl'
import { useAccountUpdate } from '@renderer/context/AccountContext'
import ExclamationTriangle from '@renderer/icons/exclamation-triangle'

import { AccountType } from '@shared/common/types'

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

const ACCOUNT_STATUS = {
  LOGIN: 'Login',
  LOGOUT: 'Logout',
  EXIT: 'Exit',
  IN_PROGRESS: 'In-Progress'
} as const

interface AccountPlatformProps {
  account: AccountType
  index: number
  highlight: string
}

interface AccountState {
  loginID: string
  buttonText: string
  log: string | null

  currency: string | null

  cashBalance: string
  outstanding: string
  givenCredit: string
  betCredit: string

  checkBet: boolean
  checkRefresh: boolean
  checkAutoLogin: boolean
  checkLockURL: boolean
  statusLogin: string | null
}

type CheckboxStateKey = {
  [K in keyof AccountState]: AccountState[K] extends boolean ? K : never
}[keyof AccountState]

const mapAccountToState = (source: AccountType): AccountState => ({
  loginID: source.loginID,
  buttonText: source.status,
  log: source.textLog,
  currency: source.currency,
  cashBalance: source.cashBalance || '0',
  outstanding: source.outstanding || '0',
  givenCredit: source.givenCredit || '0',
  betCredit: source.credit || '0',
  checkBet: Boolean(source.checkBoxBet),
  checkRefresh: Boolean(source.checkBoxRefresh),
  checkAutoLogin: Boolean(source.checkBoxAutoLogin),
  checkLockURL: Boolean(source.checkBoxLockURL),
  statusLogin: source.statusLogin
})

const applyAccountUpdate = (prev: AccountState, update: AccountType): AccountState => ({
  ...prev,
  loginID: update.loginID ?? prev.loginID,
  buttonText: update.status ?? prev.buttonText,
  log: update.textLog ?? prev.log,
  currency: update.currency ?? prev.currency,
  cashBalance: update.cashBalance ?? prev.cashBalance,
  outstanding: update.outstanding ?? prev.outstanding,
  givenCredit: update.givenCredit ?? prev.givenCredit,
  betCredit: update.credit ?? prev.betCredit,
  statusLogin: update.statusLogin ?? prev.statusLogin,
  checkBet: update.checkBoxBet !== undefined ? Boolean(update.checkBoxBet) : prev.checkBet,
  checkRefresh:
    update.checkBoxRefresh !== undefined ? Boolean(update.checkBoxRefresh) : prev.checkRefresh,
  checkAutoLogin:
    update.checkBoxAutoLogin !== undefined
      ? Boolean(update.checkBoxAutoLogin)
      : prev.checkAutoLogin,
  checkLockURL:
    update.checkBoxLockURL !== undefined ? Boolean(update.checkBoxLockURL) : prev.checkLockURL
})

const formatBalance = (value: string): string =>
  (Math.floor(Number(value.replace(/,/g, '')) * 100) / 100).toFixed(2)

const getBalanceClass = (value: string): string => {
  const numberValue = Number(value.replace(/,/g, ''))

  if (numberValue < 0) return 'text-red-color'
  if (numberValue > 0) return 'text-brand-color'

  return ''
}

const isTextMatched = (text: string, highlight: string): boolean => {
  if (!highlight?.trim()) return false
  return text.toLowerCase().includes(highlight.toLowerCase())
}

const AccountPlatform: React.FC<AccountPlatformProps> = ({ account, index, highlight }) => {
  const updateData = useAccountUpdate()

  const [accountState, setAccountState] = useState<AccountState>(() => mapAccountToState(account))

  useEffect(() => {
    setAccountState(mapAccountToState(account))
  }, [account])

  useEffect(() => {
    if (updateData?.id === account.id) {
      setAccountState((prev) => applyAccountUpdate(prev, updateData))
    }
  }, [updateData, account.id])

  const deleteAccount = useCallback(() => {
    window.electron.ipcRenderer.send('DeleteAccount', account)
  }, [account])

  const handleCheckboxChange = useCallback(
    (field: string, stateKey: CheckboxStateKey) => {
      const newValue = !accountState[stateKey]
      window.electron.ipcRenderer.send('UpdateAccount', {
        accountId: account.id,
        field,
        value: newValue ? 1 : 0
      })
      setAccountState((prev) => ({ ...prev, [stateKey]: newValue }))
    },
    [account.id, accountState]
  )

  const handleAction = useCallback(() => {
    if (accountState.buttonText === ACCOUNT_STATUS.LOGIN) {
      window.electron.ipcRenderer.send('LoginAccount', account)
      setAccountState((prev) => ({
        ...prev,
        buttonText: ACCOUNT_STATUS.IN_PROGRESS,
        log: 'Waiting for login...'
      }))
    } else if (
      accountState.buttonText === ACCOUNT_STATUS.LOGOUT ||
      accountState.buttonText === ACCOUNT_STATUS.EXIT
    ) {
      window.electron.ipcRenderer.send('LogoutAccount', account)
      setAccountState((prev) => ({
        ...prev,
        buttonText: ACCOUNT_STATUS.LOGIN,
        log: null
      }))
    }
  }, [account, accountState.buttonText])

  const buttonClass = useMemo(() => {
    const classes: Record<string, string> = {
      [ACCOUNT_STATUS.LOGOUT]: 'underline text-[#FF0000] hover:cursor-pointer',
      [ACCOUNT_STATUS.EXIT]: 'underline text-[#FF0000] hover:cursor-pointer',
      [ACCOUNT_STATUS.IN_PROGRESS]: 'text-[#FF8C00]'
    }
    return classes[accountState.buttonText] || 'underline text-brand-color hover:cursor-pointer'
  }, [accountState.buttonText])

  const isLoggedOut =
    accountState.buttonText === ACCOUNT_STATUS.LOGIN ||
    accountState.buttonText === ACCOUNT_STATUS.IN_PROGRESS

  const logClassName = useMemo(() => {
    if (
      ((accountState.buttonText === ACCOUNT_STATUS.LOGOUT ||
        accountState.buttonText === ACCOUNT_STATUS.EXIT) &&
        accountState.statusLogin === 'Fail') ||
      (accountState.buttonText === ACCOUNT_STATUS.IN_PROGRESS &&
        accountState.log?.includes('ERROR'))
    ) {
      return 'text-[#FF0000]'
    }

    if (
      ([ACCOUNT_STATUS.IN_PROGRESS, ACCOUNT_STATUS.LOGOUT] as string[]).includes(
        accountState.buttonText
      )
    ) {
      return 'text-brand-color'
    }

    return 'text-red-color'
  }, [accountState.buttonText, accountState.statusLogin, accountState.log])

  const canOperateAccount = Boolean(account.loginID && account.password)
  const isHighlighted = isTextMatched(account.platformName + account.loginID, highlight)

  return (
    <div className="flex items-center text-xs h-[30px] min-w-max border-b border-border-default bg-[#f5f5f5]">
      <div className="flex items-center font-semibold">
        <div className="w-[35px] text-center mr-1 text-[10px]">{index + 1}</div>
        <div className="flex w-[110px] ">
          {!account.statusPair && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <ExclamationTriangle
                    className={twMerge(
                      'size-5  mr-1',
                      !account.loginID || !account.password
                        ? 'text-red-500 hover:text-[#FF0000]'
                        : 'text-[#FFA500] hover:text-[#FF8C00]'
                    )}
                  />
                </TooltipTrigger>
                <TooltipContent className="bg-white text-brand-color border border-gray-300 rounded-md ml-20 mb-[-8px] shadow-[rgba(0,_0,_0,_0.24)_0px_3px_8px]">
                  {!account.loginID || !account.password ? (
                    <div>
                      <p className="text-gray-700 font-bold ">Cannot login to this account</p>
                      <p className="text-gray-700  ">
                        Account: Not setup enough username or password
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-gray-700 font-bold ">
                        Cannot bet on this account - Account pair not set up
                      </p>
                      <p className="text-gray-700  ">
                        Account: {account.platformName}-{account.loginID} is not set up for betting
                      </p>
                    </div>
                  )}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {isHighlighted ? (
            <div className="bg-yellow-300 p-[3px]">
              <AccountInfo account={{ ...account, loginID: accountState.loginID }} />
            </div>
          ) : (
            <AccountInfo account={{ ...account, loginID: accountState.loginID }} />
          )}
        </div>
      </div>

      <div className="w-[170px]">
        <OptionsUrl account={account} />
      </div>

      <div className="w-[82px]">
        <button
          onClick={canOperateAccount ? handleAction : undefined}
          className={twMerge(
            'font-bold w-[85px] text-center text-xs',
            canOperateAccount ? buttonClass : 'text-gray-600'
          )}
        >
          {accountState.buttonText}
        </button>
      </div>

      <div className="text-green-color font-bold w-[60px] min-w-[60px]  flex justify-center items-center">
        {accountState.currency || '-'}
      </div>

      <div className="w-[85px] min-w-[85px] flex justify-center items-center font-bold">
        <p
          className={twMerge(
            'ml-2 h-full font-bold',
            !isLoggedOut ? getBalanceClass(accountState.cashBalance) : ''
          )}
        >
          {isLoggedOut ? 0 : formatBalance(accountState.cashBalance)}
        </p>
      </div>

      <div className="w-[80px] min-w-[80px] flex justify-center items-center font-bold">
        <p
          className={twMerge(
            'ml-2 h-full font-bold',
            !isLoggedOut ? getBalanceClass(accountState.outstanding) : ''
          )}
        >
          {isLoggedOut ? 0 : formatBalance(accountState.outstanding)}
        </p>
      </div>

      <div className="w-[66px] min-w-[66px] flex justify-center items-center font-bold">
        <p
          className={twMerge(
            'ml-2 h-full font-bold',
            !isLoggedOut ? getBalanceClass(accountState.betCredit) : ''
          )}
        >
          {isLoggedOut ? 0 : formatBalance(accountState.betCredit)}
        </p>
      </div>

      <div className="w-[80px] min-w-[80px] flex justify-center items-center font-bold">
        <p
          className={twMerge(
            'ml-2 h-full font-bold',
            !isLoggedOut ? getBalanceClass(accountState.givenCredit) : ''
          )}
        >
          {isLoggedOut ? 0 : formatBalance(accountState.givenCredit)}
        </p>
      </div>

      <div className="flex h-6 justify-center items-center ">
        <div className="flex h-full">
          <CheckboxField
            key="checkbox_bet"
            id={`${account.id}_checkbox_bet`}
            checked={accountState.checkBet}
            onChange={() => handleCheckboxChange('checkBoxBet', 'checkBet')}
            className={'w-[33px] flex items-center justify-center'}
          />
          <CheckboxField
            key="checkbox_refresh"
            id={`${account.id}_checkbox_refresh`}
            checked={accountState.checkRefresh}
            onChange={() => handleCheckboxChange('checkBoxRefresh', 'checkRefresh')}
            className={'w-[48px] flex items-center justify-center'}
          />
          <CheckboxField
            key="checkbox_autoLogin"
            id={`${account.id}_checkbox_autoLogin`}
            checked={accountState.checkAutoLogin}
            onChange={() => handleCheckboxChange('checkBoxAutoLogin', 'checkAutoLogin')}
            className={'w-[75px] flex items-center justify-center'}
          />
          <CheckboxField
            key="checkbox_lockURL"
            id={`${account.id}_checkbox_lockURL`}
            checked={accountState.checkLockURL}
            onChange={() => handleCheckboxChange('checkBoxLockURL', 'checkLockURL')}
            className={'w-[60px] flex items-center justify-center'}
          />
        </div>
      </div>
      <div
        className={twMerge(
          'flex-1 h-6 flex text-sm items-center justify-start overflow-hidden text-ellipsis w-[155px] min-w-[155px]',
          logClassName
        )}
      >
        {(
          [ACCOUNT_STATUS.IN_PROGRESS, ACCOUNT_STATUS.LOGOUT, ACCOUNT_STATUS.EXIT] as string[]
        ).includes(accountState.buttonText) && (
          <p className="px-1 whitespace-nowrap overflow-hidden text-ellipsis font-medium text-xs">
            {accountState.log}
          </p>
        )}
      </div>
      <div className="pr-2">
        <DeleteAccount deleteAccount={deleteAccount} />
      </div>
    </div>
  )
}

export default React.memo(AccountPlatform)
