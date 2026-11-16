import React from 'react'
import { useTranslation } from 'react-i18next'

const Actions = ({
  addAccountPair,
  removeAccountPair,
  addAllAccountPair,
  removeAllAccountPair,
  addSelectionAccountPair,
  handleClearInvalidAccount
}) => {
  const { t } = useTranslation('main')
  return (
    <div className="flex flex-col gap-1 py-5 pl-6">
      <button
        className="outline-none border border-zinc-400 w-44 font-bold text-[#0000FF] rounded p-[1px] bg-white hover:border-blue-400"
        onClick={addAccountPair}
      >
        {t('add')} {'>'}
      </button>
      <button
        className=" outline-none border border-zinc-400 w-44 font-bold text-[#FF0000] rounded p-[1px] bg-white hover:border-blue-400"
        onClick={removeAccountPair}
      >
        {'<'} {t('remove')}
      </button>

      <button
        className="outline-none border border-zinc-400 w-44 font-bold text-[#0000FF] rounded p-[1px] bg-white hover:border-blue-400"
        onClick={addAllAccountPair}
      >
        {t('add_all')} {'>>'}
      </button>
      <button
        className="outline-none border border-zinc-400 w-44 font-bold text-[#FF0000] rounded p-[1px] bg-white hover:border-blue-400"
        onClick={removeAllAccountPair}
      >
        {'<<'} {t('remove_all')}
      </button>
      <button
        className="outline-none border border-zinc-400 w-44 font-bold text-[#0000FF] rounded p-[1px] bg-white hover:border-blue-400"
        onClick={addSelectionAccountPair}
      >
        {t('add_selection')} {'>>>'}
      </button>

      <button className="outline-none border border-zinc-400 w-44 font-bold text-black  rounded p-[1px] bg-white  hover:border-blue-400   flex justify-center ">
        <div className="bg-[#fab8b8] m-[1px] w-full" onClick={handleClearInvalidAccount}>
          {t('clear_invalid_account')}
        </div>
      </button>
    </div>
  )
}

export default React.memo(Actions)
