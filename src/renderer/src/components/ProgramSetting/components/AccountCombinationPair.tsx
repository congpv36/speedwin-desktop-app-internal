import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Checkbox } from '@renderer/components/ui/checkbox'
import { updateTableAccountQuickAmount } from '@renderer/lib/updateTableAccountQuickAmount'

import { getThemeClass } from '@shared/common/constants'

const AccountCombinationPair = ({ listCombination, setListCombination }) => {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const [selectAll, setSelectAll] = useState(false)

  const updateData = (dataUpdate) => {
    setListCombination((prev) => {
      return updateTableAccountQuickAmount(prev, dataUpdate)
    })
  }

  const updateSelectAll = (checked): void => {
    setSelectAll(checked)
    setListCombination((prev) =>
      prev.map((item) => {
        return { ...item, check: checked }
      })
    )
  }

  return (
    <div className=" border-border-default rounded-lg min-w-[300px]">
      {/* Header */}
      <div className="px-4 py-[6px] border-b border-border-default">
        <div className="flex items-center gap-2">
          <Checkbox
            id="checkAll"
            checked={selectAll}
            onCheckedChange={(checked) => {
              updateSelectAll(checked)
            }}
          />
          <label htmlFor="checkAll" className="cursor-pointer font-medium text-sm">
            {tc('select_all')}
          </label>
        </div>
      </div>

      {/* List */}
      <div className="h-[383px] custom-scrollbar">
        {listCombination.map((accountPair, index) => {
          return (
            <div
              key={accountPair.id}
              className={`flex items-center px-4 py-3 whitespace-nowrap hover:bg-hover-default/50 transition-colors ${
                index !== listCombination.length - 1 ? 'border-b border-border-default' : ''
              }`}
            >
              <Checkbox
                id={accountPair.id}
                checked={accountPair.check}
                onCheckedChange={(checked) => {
                  updateData({
                    id: accountPair.id,
                    check: checked
                  })
                }}
              />

              <label
                htmlFor={accountPair.id}
                className="ml-2 flex-1 cursor-pointer transition-colors text-xs"
              >
                <span className={`${getThemeClass('text')} font-medium text-sm`}>
                  {accountPair.account1.platform}
                </span>
                <span className="font-medium text-sm">__ {accountPair.account1.loginID}</span>
                <span className="mx-2 font-medium text-sm">{t('vs')}</span>
                <span className={`${getThemeClass('text')} font-medium text-sm`}>
                  {accountPair.account2.platform}
                </span>
                <span className="font-medium text-sm">__ {accountPair.account2.loginID}</span>
              </label>
            </div>
          )
        })}

        {listCombination.length === 0 && (
          <div className="px-3 py-6 text-center text-gray-500 text-xs">
            {t('no_combinations_available')}
          </div>
        )}
      </div>
    </div>
  )
}

export default React.memo(AccountCombinationPair)
