import { useEffect, useState } from 'react'

import {
  sanitizeCustomIP,
  sanitizeProxyScope
} from '@renderer/components/SportsBook/DetailSportsBook/QuickActions/AccountList/utils'

import { AccountType, SportsBookType } from '@shared/common/types'

export function useAccountListRows(sportsBook: SportsBookType) {
  const [data, setData] = useState<AccountType[]>([])
  const [loginIDErrors, setLoginIDErrors] = useState<Record<number, string>>({})

  useEffect(() => {
    const fetchAccounts = async () => {
      const listAccountByPlatform = await window.electron.ipcRenderer.invoke(
        'GetListAccountByPlatform',
        sportsBook.platform
      )
      setData(listAccountByPlatform)
    }
    fetchAccounts()
  }, [])

  const handleMoveUp = (index: number) => {
    if (index <= 0) return
    setData((prev) => {
      const updated = [...prev]
      ;[updated[index - 1], updated[index]] = [updated[index], updated[index - 1]]

      const temp = updated[index].orderNumber
      updated[index].orderNumber = updated[index - 1].orderNumber
      updated[index - 1].orderNumber = temp

      return [...updated]
    })
  }

  const handleMoveDown = (index: number) => {
    setData((prev) => {
      if (index >= prev.length - 1) return prev

      const updated = [...prev]
      ;[updated[index], updated[index + 1]] = [updated[index + 1], updated[index]]

      const temp = updated[index].orderNumber
      updated[index].orderNumber = updated[index + 1].orderNumber
      updated[index + 1].orderNumber = temp

      return updated
    })
  }

  const handleMoveToFinal = (index: number) => {
    setData((prev) => {
      if (index >= prev.length - 1) return prev

      const updated = [...prev]
      const [moved] = updated.splice(index, 1)
      updated.push(moved)

      return updated.map((row, i) => ({ ...row, orderNumber: i }))
    })
  }

  const checkDuplicateLoginID = (value: string, rowIndex: number) => {
    if (!value.trim()) return false
    return data.some((row, idx) => idx !== rowIndex && row.loginID === value)
  }

  const handleSaveAccountList = (sportsBookId: string | undefined, onSaved: () => void) => {
    const newErrors: Record<number, string> = {}
    data.forEach((row, index) => {
      if (checkDuplicateLoginID(row.loginID ?? '', index)) {
        newErrors[index] = 'This account already exists!'
      }
    })
    if (Object.keys(newErrors).length) {
      setLoginIDErrors(newErrors)
      return
    }

    const dataAccountNew = data.map((original) => {
      const trimmedOriginal = Object.fromEntries(
        Object.entries(original).map(([key, value]) =>
          typeof value === 'string' ? [key, value.trim()] : [key, value]
        )
      )

      trimmedOriginal.proxyScope = sanitizeProxyScope(trimmedOriginal.proxyScope)
      trimmedOriginal.customIP = sanitizeCustomIP(trimmedOriginal.customIP)

      return trimmedOriginal
    })

    window.electron.ipcRenderer.send('SaveAccountListWindow', { sportsBookId, dataAccountNew })
    onSaved()
  }

  return {
    data,
    setData,
    loginIDErrors,
    setLoginIDErrors,
    handleMoveUp,
    handleMoveDown,
    handleMoveToFinal,
    handleSaveAccountList
  }
}
