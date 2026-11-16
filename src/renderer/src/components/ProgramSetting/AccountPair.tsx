import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import AddSelectedAccountPairModal from '@renderer/windows/AddSelectedAccountPair'
import { CheckCircle } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'

import BetTo from '@renderer/components/AccountPair/BetSetting/DetailedSetting/BetTo'
import GameRange from '@renderer/components/AccountPair/BetSetting/DetailedSetting/GameRange'
import { Confirmation } from '@renderer/components/NotificationPopup/Confirmation'
import { NotificationError } from '@renderer/components/NotificationPopup/NotificationError'
import { AccountPairContext, AccountPairProvider } from '@renderer/context/AccountPairContext'
import { generateAccountData } from '@renderer/lib/generateAccountData'
import { generateAddAllAccountPair } from '@renderer/lib/generateAddAllAccountPair'
import { getBetText } from '@renderer/lib/getBetText'
import { sanitizeAccountsData } from '@renderer/lib/sanitizeAccountsData'
import ExclamationTriangle from '@renderer/icons/exclamation-triangle'

import { getThemeClass } from '@shared/common/constants'
import { AccountPairType } from '@shared/common/types'
import { AccountType } from '@shared/common/types'
import { CHECK_BOX_DETAIL_SETTING } from '@shared/renderer/constants'

import { Button } from '../ui/button'
import { Checkbox } from '../ui/checkbox'
import { InputNumber } from '../ui/input-number'
import { Label } from '../ui/label'
import { RadioGroup, RadioGroupItem } from '../ui/radio-group'
import AmountRounding from './components/AmountRounding'
import LineRangeSettingsModal from './modal/LineRangeSettingsModal'
import QuickAmountRounderSettingModal from './modal/QuickAmountRounderSettingModal'
import QuickAmountSettingModal from './modal/QuickAmountSettingModal'
import QuickBetTargetSettingModal from './modal/QuickBetTargetSettingModal'
import QuickOddsRangeSettingModal from './modal/QuickOddsRangeSettingModal'

const AccountSelectionContext = React.createContext<{
  account1: AccountType | undefined
  account2: AccountType | undefined
  setAccount1: (account: AccountType) => void
  setAccount2: (account: AccountType) => void
}>({
  account1: undefined,
  account2: undefined,
  setAccount1: () => {},
  setAccount2: () => {}
})

const Account1List = () => {
  const { t } = useTranslation('main')
  const context = useContext(AccountPairContext)
  const selectionContext = useContext(AccountSelectionContext)
  const { listAccount } = context.ListAccount

  const handleSelectAccount = (account: AccountType) => {
    selectionContext.setAccount1(account)
  }

  return (
    <div className="w-1/2 text-sm  rounded-lg border-t border-r border-l border-border-default overflow-hidden rounded-r-none bg-white">
      <div className="px-4 py-1 font-semibold border-b whitespace-nowrap  border-border-default">
        {t('account_1')}
      </div>

      <div className="overflow-y-auto max-h-80">
        {listAccount.map((account) => (
          <div
            key={account.id}
            className={`px-4 py-1 border-b border-border-default hover:${getThemeClass('bg')} hover:text-white cursor-pointer transition-colors ${
              selectionContext.account1?.id === account.id
                ? `${getThemeClass('bg')} text-white font-bold`
                : ''
            }`}
            onClick={() => handleSelectAccount(account)}
          >
            <div className="whitespace-nowrap overflow-hidden min-w-0 text-[14px]">
              <span className="font-semibold">{account.platformName}</span>__ {account.loginID}
            </div>
          </div>
        ))}
        {listAccount.length === 0 && (
          <div className="px-4 py-8 text-center text-gray-500">{t('no_accounts_available')}</div>
        )}
      </div>
    </div>
  )
}

const Account2List = () => {
  const { t } = useTranslation('main')
  const context = useContext(AccountPairContext)
  const selectionContext = useContext(AccountSelectionContext)
  const { listAccount } = context.ListAccount

  const handleSelectAccount = (account: AccountType) => {
    selectionContext.setAccount2(account)
  }

  return (
    <div className="w-1/2  text-sm  rounded-lg border-t border-r border-l-0 border-border-default overflow-hidden rounded-l-none bg-white">
      <div className="px-4 py-1 font-semibold border-b whitespace-nowrap border-border-default">
        {t('account_2')}
      </div>

      <div className="overflow-y-auto max-h-80">
        {listAccount.map((account) => (
          <div
            key={account.id}
            className={`px-4 py-1 border-b  border-border-default hover:text-white hover:${getThemeClass('bg')} cursor-pointer transition-colors ${
              selectionContext.account2?.id === account.id
                ? `${getThemeClass('bg')} text-white font-bold`
                : ''
            }`}
            onClick={() => handleSelectAccount(account)}
          >
            <div className="whitespace-nowrap overflow-hidden min-w-0 text-[14px]">
              <span className="font-semibold">{account.platformName}</span>__ {account.loginID}
            </div>
          </div>
        ))}
        {listAccount.length === 0 && (
          <div className="px-4 py-8 text-center text-gray-500">{t('no_accounts_available')}</div>
        )}
      </div>
    </div>
  )
}

const CombinationsList = () => {
  const { t } = useTranslation('main')
  const context = useContext(AccountPairContext)
  const { listAccountPair, currentAccountPair, setCurrentAccountPair } = context.Combination

  const containerRef = useRef<HTMLDivElement>(null)
  const [isFocused, setIsFocused] = useState(false)

  const handleSelectAccountPair = (accountPair: AccountPairType) => {
    setCurrentAccountPair(accountPair)
  }

  const moveSelection = useCallback(
    (direction: 'prev' | 'next') => {
      const index = listAccountPair.findIndex((pair) => pair.id === currentAccountPair.id)
      if (index === -1) return

      let newIndex = index
      if (direction === 'prev' && index > 0) {
        newIndex = index - 1
      } else if (direction === 'next' && index < listAccountPair.length - 1) {
        newIndex = index + 1
      }

      if (newIndex !== index) {
        setCurrentAccountPair(listAccountPair[newIndex])
      }
    },
    [listAccountPair, currentAccountPair, setCurrentAccountPair]
  )

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowLeft'].includes(e.key)) {
        e.preventDefault()
        moveSelection('prev')
      } else if (['ArrowDown', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        moveSelection('next')
      }
    }

    if (isFocused) {
      window.addEventListener('keydown', handleKeyDown)
    } else {
      window.removeEventListener('keydown', handleKeyDown)
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isFocused, moveSelection])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current?.contains(event.target as Node)) {
        setIsFocused(true)
      } else {
        setIsFocused(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className=" rounded-[8px] border text-sm border-border-default overflow-hidden h-[789px] bg-white"
    >
      {/* Header */}
      <div className="px-3 py-1 text-sm  font-semibold border-b border-border-default">
        {t('combination_s')}
      </div>

      {/* List */}
      <div className="overflow-y-auto h-[calc(500px-40px)] custom-scrollbar">
        {listAccountPair.map((accountPair) => (
          <div
            key={accountPair.id}
            className={`px-1 py-1 border-b border-border-default hover:${getThemeClass('bg')} hover:text-white cursor-pointer transition-colors flex justify-between items-center ${
              currentAccountPair.id === accountPair.id
                ? `${getThemeClass('bg')} text-white font-bold`
                : ''
            }`}
            onClick={() => handleSelectAccountPair(accountPair)}
          >
            <div className="flex w-full items-center">
              <div className="flex items-center gap-1 w-[220px]">
                <span className="text-sm whitespace-nowrap font-semibold">
                  {accountPair.account1.platform}__
                </span>
                <div className="text-sm  whitespace-nowrap">{accountPair.account1.loginID}</div>
              </div>
              <div className="mr-2 w-[5%] text-center flex-shrink-0 font-bold ">{t('vs')}</div>
              <div className="flex items-center gap-1 w-[220px]">
                <span className="text-sm whitespace-nowrap">{accountPair.account2.platform}__</span>
                <div className="text-sm  whitespace-nowrap">{accountPair.account2.loginID}</div>
              </div>
            </div>
          </div>
        ))}

        {listAccountPair.length === 0 && (
          <div className="px-4 py-8 text-center text-gray-500">
            {t('no_combinations_available')}
          </div>
        )}
      </div>
    </div>
  )
}

const ActionButtons = ({ setShowSaveSuccess, setMessageSuccess, openAddSelectionModal }) => {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const context = useContext(AccountPairContext)
  const selectionContext = useContext(AccountSelectionContext)
  const { listAccountPair, setListAccountPair, setCurrentAccountPair, currentAccountPair } =
    context.Combination
  const { listAccount, setListAccount } = context.ListAccount
  const { setIsClearInvalidAccount } = context.ClearInvalidAccount

  const profile = localStorage.getItem('profile')
  const isTrialAccount = profile ? JSON.parse(profile)?.isTrialAccount : false

  const [title, setTitle] = useState(t('error'))
  const [messageError, setMessageError] = useState('')
  const [showAlertError, setShowAlertError] = useState(false)
  const [showAlertMsg, setShowAlertMsg] = useState(false)
  const [actionYes, setActionYes] = useState<() => void>(() => {})

  const addAccountPair = useCallback(async () => {
    if (!selectionContext.account1 || !selectionContext.account2) {
      setMessageError(tc('no_item_selected'))
      setShowAlertError(true)
      return
    }

    const [firstAccount, secondAccount] = [
      selectionContext.account1,
      selectionContext.account2
    ].sort((a, b) =>
      a.platformName === b.platformName
        ? a.loginID.localeCompare(b.loginID)
        : a.platformName.localeCompare(b.platformName)
    )

    const id1 = firstAccount.id
    const id2 = secondAccount.id

    const isPairExist = listAccountPair.some(
      ({ account1, account2 }) =>
        (account1.id === id1 && account2.id === id2) || (account1.id === id2 && account2.id === id1)
    )

    if (isPairExist) {
      setMessageError(t('this_account_pair_already_exists'))
      setShowAlertError(true)
      return
    }

    const accountPair = {
      id: uuidv4() as string,
      isValid: 0,
      key: '',
      account1: generateAccountData(firstAccount, isTrialAccount),
      account2: generateAccountData(secondAccount, isTrialAccount)
    }

    accountPair.isValid = accountPair.account1.platform === accountPair.account2.platform ? 0 : 1
    accountPair.key = `${accountPair.account1.platform}_${accountPair.account2.platform}`

    setListAccountPair([...listAccountPair, accountPair])
    setCurrentAccountPair(accountPair)
  }, [
    selectionContext.account1,
    selectionContext.account2,
    listAccountPair,
    setListAccountPair,
    setCurrentAccountPair
  ])

  const showConfirmation = useCallback(
    (title: string, message: string, actionYesCallback: () => void) => {
      setTitle(title)
      setMessageError(message)
      setShowAlertMsg(true)
      setActionYes(() => actionYesCallback)
    },
    []
  )

  const addAllCombinations = useCallback(() => {
    if (!listAccount.length) {
      setMessageError(tc('no_item_selected'))
      setShowAlertError(true)
      return
    }

    showConfirmation(tc('confirmation'), t('add_all_combinations_confirm'), () => {
      const allPairs = generateAddAllAccountPair(listAccount)
      setListAccountPair(allPairs)
      setCurrentAccountPair(allPairs[0])
      setShowAlertMsg(false)
      showToast(t('all_combinations_added'))
    })
  }, [listAccount, showConfirmation, setListAccountPair, setCurrentAccountPair])

  const addSelection = () => {
    openAddSelectionModal()
  }

  const clearInvalidAccounts = useCallback(() => {
    showConfirmation(tc('confirmation'), t('confirm_clear_invalid_accounts'), () => {
      setIsClearInvalidAccount()
      const validAccounts = listAccount.filter((account) => account.statusDelete === 0)
      const dataIds = new Set(validAccounts.map((validAccount) => validAccount.id))
      const validCombination = listAccountPair.filter(
        (item) => dataIds.has(item.account1.id) && dataIds.has(item.account2.id)
      )
      setListAccount(validAccounts)
      setListAccountPair(validCombination)
      setCurrentAccountPair(validCombination[0])
      setShowAlertMsg(false)
      showToast(t('invalid_accounts_cleared'))
    })
  }, [
    showConfirmation,
    setIsClearInvalidAccount,
    listAccount,
    listAccountPair,
    setListAccount,
    setListAccountPair
  ])

  const removeAllCombinations = useCallback(() => {
    if (!listAccountPair.length) {
      setMessageError(tc('no_item_selected'))
      setShowAlertError(true)
      return
    }

    showConfirmation(tc('confirmation'), t('delete_all_combinations_confirm'), () => {
      setListAccountPair([])
      setCurrentAccountPair({} as AccountPairType)
      setShowAlertMsg(false)
      showToast(t('all_combinations_removed'))
    })
  }, [listAccountPair, showConfirmation, setListAccountPair, setCurrentAccountPair])

  const removeCombination = useCallback(() => {
    if (!listAccountPair.length) {
      setMessageError(tc('no_item_selected'))
      setShowAlertError(true)
      return
    }

    showConfirmation(tc('confirmation'), t('delete_selected_combinations_confirm'), () => {
      setShowAlertMsg(false)
      setListAccountPair(
        listAccountPair.filter((accountPair) => accountPair.id !== currentAccountPair.id)
      )
      const updatedPairs = listAccountPair.filter((pair) => pair.id !== currentAccountPair.id)
      if (updatedPairs.length > 0) {
        setCurrentAccountPair(updatedPairs[0])
      } else {
        setCurrentAccountPair({} as AccountPairType)
      }
      showToast(t('combination_removed'))
    })
  }, [
    listAccountPair,
    currentAccountPair,
    showConfirmation,
    setListAccountPair,
    setCurrentAccountPair
  ])
  const showToast = (message: string) => {
    setShowSaveSuccess(true)
    setMessageSuccess(message)
    setTimeout(() => {
      setShowSaveSuccess(false)
    }, 2000)
  }
  return (
    <>
      <div className="flex gap-2 p-2 mb-4 items-center justify-between ">
        <div className="flex gap-4 items-center">
          <Button className="whitespace-nowrap" onClick={addAccountPair}>
            {t('add_combination')}
          </Button>
          <Button
            className="text-sm font-semibold whitespace-nowrap border-[1px] border-border-default hover:border-gray-400 text-text-default bg-white"
            onClick={addAllCombinations}
            variant="bordered-white"
          >
            {t('add_all_combinations')}
          </Button>

          <div
            onClick={addSelection}
            className="text-sm font-medium whitespace-nowrap cursor-pointer border-[1px] text-text-default bg-white border-border-default hover:border-gray-400 py-[7px] px-[17px] rounded-[6px]"
          >
            {t('add_selection')}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div
            onClick={clearInvalidAccounts}
            className="text-sm font-medium border-[1px]  bg-white text-red-color border-red-300 hover:border-red-color cursor-pointer whitespace-nowrap py-[7px] px-[17px] rounded-[6px]"
          >
            {t('clear_invalid_accounts')}
          </div>
          <Button
            onClick={removeAllCombinations}
            variant="bordered-white"
            className="text-red-color bg-white border-red-300 whitespace-nowrap hover:border-red-color px-4"
          >
            {t('remove_all_combinations')}
          </Button>
          <Button
            className="whitespace-nowrap text-white"
            onClick={removeCombination}
            variant="destructive"
          >
            {t('remove_combination')}
          </Button>
        </div>
      </div>

      {/* Notifications */}
      <NotificationError
        showAlertDialog={showAlertError}
        setShowAlertDialog={setShowAlertError}
        title={title}
        messageError={messageError}
        ReactElement={<ExclamationTriangle className="size-11 mr-1" />}
      />
      <Confirmation
        title={title}
        messageError={messageError}
        showAlertDialog={showAlertMsg}
        setShowAlertDialog={setShowAlertMsg}
        actionYes={actionYes}
        ReactElement={<ExclamationTriangle className="size-11 mr-1" />}
      />
    </>
  )
}

const BetSettingsSection = () => {
  const { t } = useTranslation('main')
  const { Combination } = useContext(AccountPairContext)
  const { currentAccountPair } = Combination
  const [showPopupLineRangeSetting, setShowPopupLineRangeSetting] = useState(false)
  const [currentLineKey, setCurrentLineKey] = useState('')
  const [currentTypeAccount, setCurrentTypeAccount] = useState<'account1' | 'account2'>('account1')

  const handleShowPopupLineRange = (lineKey: string, typeAccount: 'account1' | 'account2') => {
    setCurrentLineKey(lineKey)
    setCurrentTypeAccount(typeAccount)
    setShowPopupLineRangeSetting(true)
  }

  if (!currentAccountPair || !currentAccountPair.id) {
    return (
      <div className="mt-4  border border-border-default rounded p-8 text-center">
        <p className="text-gray-500">{t('select_combination_to_configure')}</p>
      </div>
    )
  }

  return (
    <div className="mt-4 border border-border-default rounded-[8px] overflow-hidden">
      <div className="px-4 py-1 border-b border-border-default bg-[#FAFAFA">
        <h3 className="text-sm font-semibold whitespace-nowrap overflow-hidden">
          {t('bet_settings_label')}
        </h3>
      </div>

      <div className="overflow-hidden">
        <div className="grid grid-cols-2 min-w-0">
          <div className="border-r border-border-default min-w-0 overflow-hidden">
            <PlatformSettingsSection typeAccount="account1" />
            <GeneralSettingsSection
              typeAccount="account1"
              handleShowPopupLineRange={handleShowPopupLineRange}
            />
          </div>
          <div className="min-w-0 overflow-hidden">
            <PlatformSettingsSection typeAccount="account2" />
            <GeneralSettingsSection
              typeAccount="account2"
              handleShowPopupLineRange={handleShowPopupLineRange}
            />
          </div>
        </div>

        {showPopupLineRangeSetting && (
          <LineRangeSettingsModal
            setShowAmountRounderSetting={setShowPopupLineRangeSetting}
            typeAccount={currentTypeAccount}
            lineKey={currentLineKey}
          />
        )}
      </div>
    </div>
  )
}

const PlatformSettingsSection = ({ typeAccount }: { typeAccount: 'account1' | 'account2' }) => {
  const { t } = useTranslation('main')
  const { Combination } = useContext(AccountPairContext)
  const { listAccountPair, setListAccountPair, currentAccountPair } = Combination
  const [isAmountRoundingOpen, setIsAmountRoundingOpen] = useState(false)

  const profile = localStorage.getItem('profile')
  const isTrialAccount = profile ? JSON.parse(profile)?.isTrialAccount : false

  const dataAccountPair = useMemo(
    () => (typeAccount === 'account1' ? currentAccountPair.account1 : currentAccountPair.account2),
    [typeAccount, currentAccountPair]
  )

  const updateField = (field: string, value: string | number) => {
    const updatedList = listAccountPair.map((item) => {
      if (item.id === currentAccountPair.id) {
        return {
          ...item,
          [typeAccount]: {
            ...item[typeAccount],
            [field]: value
          }
        }
      }
      return item
    })
    setListAccountPair(updatedList)
  }

  const updateBetAmount = (value: number) => {
    updateField('betAmount', value)
  }

  const updateCheckOdd = (checked: boolean) => {
    updateField('checkOdd', Number(checked))
  }

  const updateOddFrom = (value: number) => {
    updateField('oddFrom', value)
  }

  const updateOddTo = (value: number) => {
    updateField('oddTo', value)
  }

  const updateBet = (checked: boolean) => {
    updateField('bet', Number(checked))
  }

  const updateContra = (checked: boolean) => {
    updateField('contra', Number(checked))
  }

  if (!currentAccountPair || !dataAccountPair) {
    return <div className="text-gray-500">{t('select_combination_to_configure')}</div>
  }

  return (
    <div className="p-2 min-w-0 overflow-hidden">
      <div className="text-center mb-2">
        <h4
          className={`${getThemeClass('text')} text-sm font-semibold whitespace-nowrap overflow-hidden`}
        >
          {dataAccountPair.platform || t('unknown_platform')}
        </h4>
        <p className="text-sm font-semibold whitespace-nowrap overflow-hidden">
          {dataAccountPair.loginID || t('unknown_account')}
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium whitespace-nowrap overflow-hidden">
            {t('bet_amount_dollar')}
          </label>
          <InputNumber
            disabled={isTrialAccount}
            precision={0}
            step={1}
            value={Number(dataAccountPair?.betAmount) ?? 100}
            onChange={(value) => updateBetAmount(value)}
          />
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <Checkbox
              id={`checkOdd_${typeAccount}`}
              checked={Boolean(dataAccountPair?.checkOdd)}
              onCheckedChange={updateCheckOdd}
            />
            <Label
              htmlFor={`checkOdd_${typeAccount}`}
              className="whitespace-nowrap overflow-hidden text-sm font-medium "
            >
              {t('check_odds')}
            </Label>
          </div>
          <div className="flex gap-2">
            <InputNumber
              precision={2}
              step={0.01}
              min={-2}
              disabled={!dataAccountPair?.checkOdd}
              value={Number(dataAccountPair?.oddFrom) ?? 0.01}
              onChange={(value) => updateOddFrom(value)}
            />
            <span className="text-sm font-medium  self-center whitespace-nowrap">
              {t('to').toLowerCase()}
            </span>
            <InputNumber
              precision={2}
              step={0.01}
              max={2}
              disabled={!dataAccountPair?.checkOdd}
              value={Number(dataAccountPair?.oddTo) ?? 0.01}
              onChange={(value) => updateOddTo(value)}
            />
          </div>
        </div>

        <div className="flex gap-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id={`bet_${typeAccount}`}
              checked={Boolean(dataAccountPair?.bet)}
              onCheckedChange={updateBet}
            />
            <Label
              htmlFor={`bet_${typeAccount}`}
              className="text-sm font-medium  whitespace-nowrap overflow-hidden"
            >
              {t('bet')}
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id={`contra_${typeAccount}`}
              checked={Boolean(dataAccountPair?.contra)}
              onCheckedChange={updateContra}
            />
            <Label
              htmlFor={`contra_${typeAccount}`}
              className=" text-sm font-medium  whitespace-nowrap overflow-hidden"
            >
              {t('contra')}
            </Label>
          </div>
        </div>

        <div className="mt-6">
          <AmountRounding
            key={`${typeAccount}-${currentAccountPair?.id}`}
            isOpen={isAmountRoundingOpen}
            onToggle={() => setIsAmountRoundingOpen(!isAmountRoundingOpen)}
            account={typeAccount}
          />
        </div>
      </div>
    </div>
  )
}

const GeneralSettingsSection = ({
  typeAccount,
  handleShowPopupLineRange
}: {
  typeAccount: 'account1' | 'account2'
  handleShowPopupLineRange: (lineKey: string, typeAccount: 'account1' | 'account2') => void
}) => {
  const { t } = useTranslation('main')
  const { Combination } = useContext(AccountPairContext)
  const { listAccountPair, setListAccountPair, currentAccountPair } = Combination

  const dataAccountPair = useMemo(
    () => (typeAccount === 'account1' ? currentAccountPair.account1 : currentAccountPair.account2),
    [typeAccount, currentAccountPair]
  )

  const updateGeneralSetting = (value: string) => {
    const updatedList = listAccountPair.map((item) => {
      if (item.id === currentAccountPair.id) {
        return {
          ...item,
          [typeAccount]: {
            ...item[typeAccount],
            generalSetting: value
          }
        }
      }
      return item
    })
    setListAccountPair(updatedList)
  }

  if (!currentAccountPair || !dataAccountPair) {
    return null
  }

  return (
    <div className="px-2 mt-8 min-w-0 overflow-hidden">
      <RadioGroup
        value={dataAccountPair?.generalSetting || 'BetAll'}
        onValueChange={updateGeneralSetting}
        className="flex justify-center space-x-4 items-center overflow-hidden"
      >
        <div className="flex items-center space-x-1 ">
          <RadioGroupItem value="BetAll" id={`BetAll_${typeAccount}`} />
          <Label
            htmlFor={`BetAll_${typeAccount}`}
            className="whitespace-nowrap overflow-hidden text-sm font-semibold"
          >
            {t('bet_all')}
          </Label>
        </div>
        <div className="flex items-center space-x-1">
          <RadioGroupItem value="NoBet" id={`NoBet_${typeAccount}`} />
          <Label
            htmlFor={`NoBet_${typeAccount}`}
            className="whitespace-nowrap overflow-hidden text-sm font-semibold"
          >
            {t('no_bet')}
          </Label>
        </div>
        <div className="flex items-center space-x-1">
          <RadioGroupItem value="BetSelected" id={`BetSelected_${typeAccount}`} />
          <Label
            htmlFor={`BetSelected_${typeAccount}`}
            className="whitespace-nowrap overflow-hidden text-sm font-semibold"
          >
            {t('bet_selected')}
          </Label>
        </div>
      </RadioGroup>
      <DetailedSettingsSection
        typeAccount={typeAccount}
        handleShowPopupLineRange={handleShowPopupLineRange}
      />
    </div>
  )
}

const DetailedSettingsSection = ({
  typeAccount,
  handleShowPopupLineRange
}: {
  typeAccount: 'account1' | 'account2'
  handleShowPopupLineRange: (lineKey: string, typeAccount: 'account1' | 'account2') => void
}) => {
  const { t } = useTranslation('main')
  const { Combination } = useContext(AccountPairContext)
  const { listAccountPair, setListAccountPair, currentAccountPair } = Combination
  const [keyCurrent, setKeyCurrent] = useState('')
  const [showBetTo, setShowBetTo] = useState(false)
  const [showGameRange, setShowGameRange] = useState(false)

  const dataAccountPair = useMemo(
    () => (typeAccount === 'account1' ? currentAccountPair.account1 : currentAccountPair.account2),
    [typeAccount, currentAccountPair]
  )

  const isBetSelected = dataAccountPair?.generalSetting === 'BetSelected'

  const updateField = (field: string, value: number) => {
    const updatedList = listAccountPair.map((item) => {
      if (item.id === currentAccountPair.id) {
        return {
          ...item,
          [typeAccount]: {
            ...item[typeAccount],
            [field]: value
          }
        }
      }
      return item
    })
    setListAccountPair(updatedList)
  }

  const updateCheckBox = (key: string, value: boolean) => {
    updateField(key, Number(value))
  }

  if (!currentAccountPair || !dataAccountPair) {
    return null
  }
  const handleLineRangeClick = (key: string) => {
    handleShowPopupLineRange(key, typeAccount)
  }

  return (
    <div className="pt-4 min-w-0 overflow-hidden">
      <div className="text-sm font-semibold mt-3 mb-1 whitespace-nowrap overflow-hidden">
        {t('detailed_settings')}
      </div>
      <div className="grid grid-cols-2  pb-2 min-w-0">
        {['FT', 'Half'].map((category) => (
          <div key={category} className="flex flex-col gap-1 space-y-2 min-w-0 overflow-hidden">
            {CHECK_BOX_DETAIL_SETTING.filter((cb) => cb.key.startsWith(category)).map(
              ({ key, label }) => {
                const labelTextBetTo = getBetText(dataAccountPair[`${key}_Detail`]?.betTo)

                return (
                  <div key={key} className="flex items-center gap-2 min-w-0 overflow-hidden">
                    <div className="flex gap-[3px] items-center min-w-0 overflow-hidden">
                      <Checkbox
                        disabled={!isBetSelected}
                        id={`${key}_${typeAccount}`}
                        checked={Boolean(dataAccountPair[key])}
                        onCheckedChange={(checked) => updateCheckBox(key, checked as boolean)}
                      />
                      <Label
                        className="cursor-pointer whitespace-nowrap overflow-hidden text-xs"
                        htmlFor={`${key}_${typeAccount}`}
                      >
                        {label}
                      </Label>
                    </div>
                    <div className="relative min-w-0 overflow-hidden">
                      <p
                        className={`${dataAccountPair[key] === 1 ? 'block' : 'hidden'} cursor-pointer underline italic text-brand-color text-xs whitespace-nowrap overflow-hidden ${isBetSelected ? '' : 'opacity-50'}`}
                        onClick={() => isBetSelected && handleLineRangeClick(key)}
                      >
                        {key.includes('PK') ? '' : labelTextBetTo}
                      </p>
                      {showBetTo && keyCurrent === key && (
                        <BetTo
                          typeAccount={typeAccount}
                          keyCurrent={keyCurrent}
                          label={label}
                          setShowBetTo={setShowBetTo}
                        />
                      )}
                    </div>
                    <div className="relative min-w-0 overflow-hidden">
                      <p
                        className={`${dataAccountPair[key] === 1 ? 'block' : 'hidden'} cursor-pointer text-end underline italic text-brand-color text-xs whitespace-nowrap overflow-hidden ${isBetSelected ? '' : 'opacity-50'}`}
                        onClick={() => isBetSelected && handleLineRangeClick(key)}
                      >
                        {dataAccountPair[`${key}_Detail`]?.range.betAll === 1
                          ? t('range_all')
                          : t('range_custom')}
                      </p>
                      {showGameRange && keyCurrent === key && (
                        <GameRange
                          typeAccount={typeAccount}
                          keyCurrent={keyCurrent}
                          label={label}
                          setShowGameRange={setShowGameRange}
                        />
                      )}
                    </div>
                  </div>
                )
              }
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

const AccountPairContent = () => {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const context = useContext(AccountPairContext)
  const { listAccountPair, currentAccountPair, setListAccountPair, setCurrentAccountPair } =
    context.Combination

  const profile = localStorage.getItem('profile')
  const isTrialAccount = profile ? JSON.parse(profile)?.isTrialAccount : false

  const { isClearInvalidAccount } = context.ClearInvalidAccount
  const [showQuickOddsRangeSetting, setShowQuickOddsRangeSetting] = useState(false)
  const [showQuickBetTargetSetting, setShowQuickBetTargetSetting] = useState(false)
  const [showQuickBetAmountSetting, setShowQuickBetAmountSetting] = useState(false)
  const [showQuickAmountRounderSetting, setShowQuickAmountRounderSetting] = useState(false)
  const [account1, setAccount1] = useState<AccountType>()
  const [account2, setAccount2] = useState<AccountType>()
  const [showSaveSuccess, setShowSaveSuccess] = useState<boolean>(false)
  const [messageSuccess, setMessageSuccess] = useState<string | null>(null)
  const [showAddSelectionModal, setShowAddSelectionModal] = useState(false)

  const handleAddSelectedPairs = (pairs: AccountPairType[]) => {
    setListAccountPair([])
    setListAccountPair(pairs)
    setCurrentAccountPair(pairs[0] ?? null)
  }

  const handleSave = () => {
    const dataAccountPair = sanitizeAccountsData(listAccountPair)
    window.electron.ipcRenderer.send('AccountPairWindow', {
      isClearInvalidAccount,
      dataAccountPair
    })

    setShowSaveSuccess(true)
    setMessageSuccess(tc('save_success'))
    setTimeout(() => {
      setShowSaveSuccess(false)
      window.electron.ipcRenderer.send('CloseAccountPairWindow')
    }, 1500)
  }

  const quickOddsRangeSetting = () => {
    setShowQuickOddsRangeSetting(true)
  }
  return (
    <AccountSelectionContext.Provider value={{ account1, account2, setAccount1, setAccount2 }}>
      <div className=" mt-2 flex flex-col overflow-y-auto max-h-[calc(100vh-200px)]">
        <div className="flex-1 overflow-auto min-h-0 py-2 custom-scrollbar">
          <div className="min-w-[1170px]">
            <ActionButtons
              setShowSaveSuccess={setShowSaveSuccess}
              setMessageSuccess={setMessageSuccess}
              openAddSelectionModal={() => setShowAddSelectionModal(true)}
            />

            <div className="flex gap-4">
              <div className="w-8/12">
                <div className="w-full flex">
                  <Account1List />
                  <Account2List />
                </div>

                <BetSettingsSection />
              </div>

              <div className="w-4/12">
                <CombinationsList />
              </div>
            </div>
          </div>
        </div>

        <div
          className={`h-[69px] flex space-x-2 py-1 px-5 flex-shrink-0 border-t border-border-default  ${currentAccountPair && currentAccountPair?.id ? 'justify-between' : 'justify-end'}`}
        >
          <div className="w-full flex justify-between py-2">
            {currentAccountPair && currentAccountPair?.id && (
              <div className="h-[37px] flex items-center border rounded-xl border-border-default overflow-hidden flex-shrink-0">
                <Button
                  className="border-r border-border-default rounded-none whitespace-nowrap"
                  onClick={quickOddsRangeSetting}
                >
                  {t('odd_range_settings')}
                </Button>
                <Button
                  className="border-r border-border-default rounded-none whitespace-nowrap"
                  onClick={() => setShowQuickBetTargetSetting(true)}
                >
                  {t('bet_target_settings')}
                </Button>
                <Button
                  disabled={isTrialAccount}
                  onClick={() => setShowQuickBetAmountSetting(true)}
                  className="border-r border-border-default rounded-none whitespace-nowrap"
                >
                  {t('amount_settings')}
                </Button>
                <Button
                  disabled={isTrialAccount}
                  onClick={() => setShowQuickAmountRounderSetting(true)}
                  className="rounded-none whitespace-nowrap"
                >
                  {t('amount_rounder_settings')}
                </Button>
                {showQuickOddsRangeSetting && (
                  <QuickOddsRangeSettingModal
                    setShowQuickOddsRangeSetting={setShowQuickOddsRangeSetting}
                  />
                )}
                {showQuickBetTargetSetting && (
                  <QuickBetTargetSettingModal
                    setShowQuickBetTargetSetting={setShowQuickBetTargetSetting}
                  />
                )}
                {showQuickBetAmountSetting && (
                  <QuickAmountSettingModal
                    setShowQuickAmountSetting={setShowQuickBetAmountSetting}
                  />
                )}
                {showQuickAmountRounderSetting && (
                  <QuickAmountRounderSettingModal
                    setShowQuickAmountRounderSetting={setShowQuickAmountRounderSetting}
                  />
                )}
              </div>
            )}
            {showAddSelectionModal && (
              <AddSelectedAccountPairModal
                onClose={() => setShowAddSelectionModal(false)}
                onSave={(pairs) => {
                  handleAddSelectedPairs(pairs)
                }}
              />
            )}
            <div className="flex-shrink-0">
              <Button onClick={handleSave} className="whitespace-nowrap w-32">
                {tc('save')}
              </Button>
            </div>
          </div>
        </div>

        {showSaveSuccess && (
          <div className="fixed top-[5%] right-[2%] bg-green-500 text-white px-4 py-2 rounded-md shadow-lg flex items-center z-50 animate-pulse">
            <CheckCircle className="w-5 h-5 mr-2" />
            <span>{messageSuccess}</span>
          </div>
        )}
      </div>
    </AccountSelectionContext.Provider>
  )
}

export default function AccountPair() {
  return (
    <AccountPairProvider>
      <AccountPairContent />
    </AccountPairProvider>
  )
}
