import { useTranslation } from 'react-i18next'

export default function HeaderListAccount() {
  const { t } = useTranslation('main')

  return (
    <div className="min-w-[800px] flex items-center h-[35px] pr-[12px] text-xs font-semibold border-b border-border-default bg-[#f5f5f5]">
      <span className="w-[35px] flex justify-center items-center h-full border-r border-border-default">
        #
      </span>
      <span className="w-[110px] pl-[16px] flex justify-start items-center h-full border-r border-border-default text-xs font-semibold">
        {t('username')}
      </span>
      <span className="w-[175px] pl-[16px] flex justify-start items-center h-full border-r border-border-default text-xs font-semibold">
        {t('url')}
      </span>
      <span className="w-[82px]  flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('actions')}
      </span>
      <span className="w-[60px] flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('currency')}
      </span>
      <span className="w-[85px] flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('cash_balance')}
      </span>
      <span className="w-[80px] flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('outstanding')}
      </span>
      <span className="w-[66px] flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('bet_credit')}
      </span>
      <span className="w-[80px] flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('given_credit')}
      </span>
      <span className="w-[33px] flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('bet')}
      </span>
      <span className="w-[48px] flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('refresh')}
      </span>
      <span className="w-[75px] flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('auto_login')}
      </span>
      <span className="w-[60px] flex justify-center items-center h-full border-r border-border-default text-xs font-semibold ">
        {t('lock_url')}
      </span>
      <span className="pl-[16px] w-[243px]"> {t('status')}</span>
    </div>
  )
}
