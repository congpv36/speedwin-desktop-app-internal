import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import Xmark from '@renderer/icons/x-mark'

const FormAddControls = ({ setIsShowFormAddControls, platform }) => {
  const { t } = useTranslation('main')
  const { t: tCommon } = useTranslation('common')

  const { id: activeId } = useParams()

  const maxControls = 300 - platform.accounts.length

  const inputRef = useRef<HTMLInputElement>(null)
  const [inputValue, setInputValue] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleOK = () => {
    if (maxControls === 0) {
      setIsShowFormAddControls(false)
      return
    }

    const parsedValue = parseInt(inputValue || '0', 10)

    if (!inputValue || isNaN(parsedValue) || parsedValue < 1 || parsedValue > maxControls) {
      setInputValue('')
      setErrorMessage(`Please enter a number between 1 and ${maxControls}`)
      return
    }

    setErrorMessage('')
    setIsShowFormAddControls(false)
    window.electron.ipcRenderer.send('AddControls', {
      activeId,
      platformName: platform.platform,
      platformURL: platform.url,
      numberAccount: +parsedValue
    })
  }

  return (
    <div className="font-medium p-5 border bg-white  border-border-default fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 shadow-lg w-96 rounded-lg">
      <div className="relative flex rounded-t-lg justify-between">
        <div className="flex items-center text-base font-bold">{t('add_multiple_accounts')}</div>
        <div
          onClick={() => setIsShowFormAddControls(false)}
          className="p-2 hover:bg-gray-200 rounded-3xl transition duration-200 ease-in-out absolute top-[-15px] right-[-15px] cursor-pointer "
        >
          <Xmark className=" cursor-pointer size-4" />
        </div>
      </div>
      <div>
        <div className="flex py-3 justify-between text-sm">
          <div className={maxControls === 0 ? 'text-[#FF0000]' : ''}>
            {maxControls === 0
              ? `${t('number_of_accounts_has_reached_limit')}`
              : `${t('number_of_accounts_to_add')} (1 to ${maxControls}):`}
            <div className="text-red-500 text-sm mt-2">{errorMessage || ''}</div>
          </div>
        </div>
        <input
          ref={inputRef}
          type="text"
          className="w-full h-[40px] bg-transparent border border-border-default rounded-lg py-[10px] px-[14px] focus:border-gray-500"
          disabled={maxControls === 0}
          maxLength={14}
          onChange={(e) => {
            setInputValue(e.target.value)
            setErrorMessage('')
          }}
        />
        <div className="flex gap-3 mt-3  h-[32px] text-sm">
          <div
            className="flex-1 border rounded-md flex items-center justify-center hover:border-gray-400 leading-none"
            onClick={() => setIsShowFormAddControls(false)}
          >
            {tCommon('cancel')}
          </div>
          <div
            className="flex-1 rounded-md text-center flex items-center justify-center  hover:bg-blue-700 bg-brand-color text-white leading-none"
            onClick={handleOK}
          >
            {tCommon('save')}
          </div>
        </div>
      </div>
    </div>
  )
}

export default React.memo(FormAddControls)
