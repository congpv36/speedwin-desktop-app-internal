import { useEffect, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'

import {
  sanitizeCustomIP,
  sanitizeProxyScope
} from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountListSwitch/utils'
import { findDuplicateLoginIDs } from '@renderer/lib/findDuplicateLoginIDs'

import { AccountSwitchType, AccountType, PlatformType, SportsBookType } from '@shared/common/types'

export function useAccountSwitchRows(sportsBook: SportsBookType) {
  const [data, setData] = useState<AccountSwitchType[]>([])
  const [platform, setPlatform] = useState<PlatformType>()

  const [showAlertMsg, setShowAlertMsg] = useState(false)
  const [duplicateLoginIDs, setDuplicateLoginIDs] = useState<string[]>([])
  const [showAlertMsgAccount, setShowAlertMsgAccount] = useState(false)
  const [duplicateLoginAccountIDs, setDuplicateLoginAccountIDs] = useState<AccountType[]>([])

  useEffect(() => {
    const fetchAccounts = async () => {
      const listAccountSwitchByPlatform = await window.electron.ipcRenderer.invoke(
        'GetListAccountSwitchByPlatform',
        sportsBook.platform
      )
      setData(listAccountSwitchByPlatform)
    }

    const fetchPlatform = async () => {
      const dataFetchPlatform = await window.electron.ipcRenderer.invoke(
        'getPlatform',
        sportsBook.platform
      )
      setPlatform(dataFetchPlatform)
    }

    fetchPlatform()
    fetchAccounts()
  }, [])

  const handleMoveUp = (index: number) => {
    if (index <= 0) return
    setData((prev) => {
      const updated = [...prev]
      ;[updated[index - 1], updated[index]] = [updated[index], updated[index - 1]]
      return updated
    })
  }

  const handleMoveDown = (index: number) => {
    setData((prev) => {
      if (index >= prev.length - 1) return prev

      const updated = [...prev]
      ;[updated[index], updated[index + 1]] = [updated[index + 1], updated[index]]
      return updated
    })
  }

  const handleClear = () => {
    setData([])
  }

  const handleAddAccounts = (accountCount: number) => {
    if (!platform) return

    const newAccounts: AccountSwitchType[] = Array.from({ length: accountCount }, () => ({
      id: uuidv4(),
      loginID: '',
      password: '',
      secret: '',
      customIP: '',
      proxyIP: '',
      platformName: platform.name,
      loginURL: platform.url,
      proxyPort: '',
      proxyUsername: '',
      proxyPassword: '',
      proxyScope: 'None'
    }))

    setData((prev) => [...prev, ...newAccounts])
  }

  const checkDuplicateWithAccountList = async (dataAccountNew: AccountSwitchType[]) => {
    const listAccountByPlatform: AccountType[] = await window.electron.ipcRenderer.invoke(
      'GetListAccountByPlatform',
      sportsBook.platform
    )

    return listAccountByPlatform.filter((a) => dataAccountNew.some((b) => a.loginID === b.loginID))
  }

  const handleSaveAccountList = async (sportsBookId: string | undefined, onSaved: () => void) => {
    const dataAccountNew = data.map((original) => {
      const trimmedOriginal = Object.fromEntries(
        Object.entries(original).map(([key, value]) =>
          typeof value === 'string' ? [key, value.trim()] : [key, value]
        )
      ) as AccountSwitchType

      trimmedOriginal.proxyScope = sanitizeProxyScope(trimmedOriginal.proxyScope)
      trimmedOriginal.customIP = sanitizeCustomIP(trimmedOriginal.customIP)

      return trimmedOriginal
    })

    const duplicateInBatch = findDuplicateLoginIDs(dataAccountNew)
    if (duplicateInBatch.length) {
      setDuplicateLoginIDs(duplicateInBatch)
      setShowAlertMsg(true)
      return
    }

    const duplicateWithAccountList = await checkDuplicateWithAccountList(dataAccountNew)
    if (duplicateWithAccountList.length) {
      setDuplicateLoginAccountIDs(duplicateWithAccountList)
      setShowAlertMsgAccount(true)
      return
    }

    window.electron.ipcRenderer.send('SaveAccountListSwitchWindow', {
      sportsBookId,
      platformName: sportsBook.platform,
      dataAccountNew
    })

    onSaved()
  }

  return {
    data,
    setData,
    platform,
    showAlertMsg,
    setShowAlertMsg,
    duplicateLoginIDs,
    showAlertMsgAccount,
    setShowAlertMsgAccount,
    duplicateLoginAccountIDs,
    handleMoveUp,
    handleMoveDown,
    handleClear,
    handleAddAccounts,
    handleSaveAccountList
  }
}
