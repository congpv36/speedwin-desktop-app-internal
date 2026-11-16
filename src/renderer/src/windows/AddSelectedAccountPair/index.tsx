import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { v4 as uuidv4 } from 'uuid'

import NotificationError from '@renderer/components/NotificationPopup/NotificationError'
import { Button } from '@renderer/components/ui/button'
import { Checkbox } from '@renderer/components/ui/checkbox'
import { generateAccountData } from '@renderer/lib/generateAccountData'
import ExclamationTriangle from '@renderer/icons/exclamation-triangle'

import { AccountPairType, AccountType } from '@shared/common/types'

export default function AddSelectedAccountPairModal({
  onClose,
  onSave
}: {
  onClose: () => void
  onSave: (pairs: AccountPairType[]) => void
}) {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const [listAccount, setListAccount] = useState<AccountType[]>([])
  const [selectedIdsList1, setSelectedIdsList1] = useState<string[]>([])
  const [selectedIdsList2, setSelectedIdsList2] = useState<string[]>([])
  const [messageError, setMessageError] = useState('')
  const [showAlertError, setShowAlertError] = useState(false)

  useEffect(() => {
    const fetchListAccount = async () => {
      const accounts = await window.electron.ipcRenderer.invoke('GetAccount1Account2')
      setListAccount(accounts || [])
    }
    fetchListAccount()
  }, [])

  const handleCheckboxChange = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    selectedIds: string[]
  ) => {
    if (selectedIds.includes(id)) setter(selectedIds.filter((s) => s !== id))
    else setter([...selectedIds, id])
  }

  const handleSave = () => {
    if (!listAccount.length) {
      onClose()
      return
    }
    if (!selectedIdsList1.length || !selectedIdsList2.length) {
      setMessageError(tc('no_item_selected'))
      setShowAlertError(true)
      return
    }

    const listAccount1 = listAccount.filter((account) => selectedIdsList1.includes(account.id))
    const listAccount2 = listAccount.filter((account) => selectedIdsList2.includes(account.id))

    const listAccountPairAddSelected: AccountPairType[] = []

    for (const a1 of listAccount1) {
      for (const a2 of listAccount2) {
        if (
          !listAccountPairAddSelected.some(
            (pair) =>
              (pair.account1.id === a1.id && pair.account2.id === a2.id) ||
              (pair.account1.id === a2.id && pair.account2.id === a1.id)
          )
        ) {
          let account1 = a1
          let account2 = a2
          if (
            account1.platformName > account2.platformName ||
            (account1.platformName === account2.platformName && account1.loginID > account2.loginID)
          ) {
            ;[account1, account2] = [account2, account1]
          }

          listAccountPairAddSelected.push({
            id: uuidv4() as string,
            isValid: account1.platformName === account2.platformName ? 0 : 1,
            key: `${account1.platformName}_${account2.platformName}`,
            account1: generateAccountData(account1),
            account2: generateAccountData(account2)
          })
        }
      }
    }

    onSave(listAccountPairAddSelected)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-[900px] max-w-[95%] bg-white rounded-md overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-default">
          <h3 className=" font-semibold">{t('add_selected_account_pair')}</h3>
          <div className="flex items-center gap-2">
            <button onClick={onClose} aria-label="Close">
              ✕
            </button>
          </div>
        </div>

        <div className="p-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="rounded-md border border-border-default overflow-hidden h-[310px] flex flex-col">
                <div className="px-4 py-2 border-b border-border-default text-sm  font-medium">
                  {t('select_account_1')}
                </div>
                <div className="flex-1 overflow-auto">
                  <div className="p-1">
                    {listAccount.map((account) => {
                      const selected = selectedIdsList1.includes(account.id)
                      return (
                        <div
                          key={`l1-${account.id}`}
                          className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded-sm transition-colors ${selected ? '' : ' '} ${account.id !== listAccount[listAccount.length - 1]?.id ? 'border-b border-border-default' : ''}`}
                          onClick={() =>
                            handleCheckboxChange(account.id, setSelectedIdsList1, selectedIdsList1)
                          }
                        >
                          <Checkbox
                            id={`list1_checkbox-${account.id}`}
                            checked={selected}
                            onChange={() =>
                              handleCheckboxChange(
                                account.id,
                                setSelectedIdsList1,
                                selectedIdsList1
                              )
                            }
                          />
                          <div className="flex-1 text-sm truncate">
                            <span className="text-brand-color font-semibold">
                              {account.platformName}
                            </span>
                            <span>__ {account?.loginID}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center px-2">
              <p className="font-bold text-brand-color">VS</p>
            </div>

            <div className="flex-1">
              <div className="rounded-md border border-border-default overflow-hidden h-[310px] flex flex-col">
                <div className="px-4 py-2 border-b border-border-default text-sm  font-medium">
                  {t('select_account_2')}
                </div>
                <div className="flex-1 overflow-auto">
                  <div className="p-1">
                    {listAccount.map((account) => {
                      const selected = selectedIdsList2.includes(account.id)
                      return (
                        <div
                          key={`l2-${account.id}`}
                          className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded-sm transition-colors ${selected ? ' ' : ''} ${account.id !== listAccount[listAccount.length - 1]?.id ? 'border-b border-border-default' : ''}`}
                          onClick={() =>
                            handleCheckboxChange(account.id, setSelectedIdsList2, selectedIdsList2)
                          }
                        >
                          <Checkbox
                            id={`list2_checkbox-${account.id}`}
                            checked={selected}
                            onCheckedChange={() =>
                              handleCheckboxChange(
                                account.id,
                                setSelectedIdsList2,
                                selectedIdsList2
                              )
                            }
                            onClick={(e) => e.stopPropagation()}
                          />
                          <div className="flex-1 text-sm truncate">
                            <span className="text-brand-color font-semibold">
                              {account.platformName}
                            </span>
                            <span>__ {account?.loginID}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <Button
              variant="bordered-white"
              className="border-border-default  hover:border-gray-400  px-3 py-1.5 w-32"
              onClick={onClose}
            >
              {tc('cancel')}
            </Button>
            <Button onClick={handleSave} className=" px-3 py-1.5 w-32 text-white">
              {tc('save')}
            </Button>
          </div>

          <NotificationError
            showAlertDialog={showAlertError}
            setShowAlertDialog={setShowAlertError}
            title={tc('no_item_selected')}
            messageError={messageError}
            ReactElement={<ExclamationTriangle className="size-11 mr-1" />}
          />
        </div>
      </div>
    </div>
  )
}
