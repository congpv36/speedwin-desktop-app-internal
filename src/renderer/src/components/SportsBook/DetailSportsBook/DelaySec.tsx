import { useTranslation } from 'react-i18next'

export default function DeylaySec({
  sportsBook,
  inputs,
  delayLogin,
  settingOff,
  handleInputChange
}) {
  const { t } = useTranslation('main')

  return (
    <div className="text-sm flex justify-between">
      <div className="flex gap-[12px] items-center ">
        <div className="font-semibold"> {t('delay')}: </div>
        <div className="flex items-center">
          <p>{t('normal')}:</p>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={10}
            value={inputs.delayNormal}
            onChange={(e) => handleInputChange('delayNormal', e.target.value)}
            className="pl-1 ml-[8px] border border-border-default w-[34px] h-[34px] rounded-[8px] outline-none  font-medium bg-white"
          />
        </div>
        <div className="flex items-center">
          <p>{t('same_game')}:</p>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={10}
            value={inputs.delaySameGame}
            onChange={(e) => handleInputChange('delaySameGame', e.target.value)}
            className="pl-1 ml-[8px] border border-border-default w-[34px] h-[34px] rounded-[8px] outline-none  font-medium  bg-white"
          />
        </div>
      </div>
      <div className="flex items-center ml-2">
        <p>{t('suggested_client')}:</p>
        <p className="text-red-color ml-2 font-bold">{sportsBook.suggestedClient}</p>
      </div>

      <div className=" border-gray-500 flex items-center ml-2">
        {delayLogin && (
          <div className="flex items-center font-medium text-xs text-[#0000FF] ml-2">
            <p>
              {t('login_next_account_in')} {delayLogin} sec
            </p>
          </div>
        )}
      </div>
      {settingOff === 'on' && (
        <>
          <div className="flex items-center font-medium  ml-2 text-[#0000FF]">
            <p>{t('switching_account_in')} : </p>

            <p>
              {inputs.switchIntervalSettingMinutes} {t('minutes')}{' '}
            </p>
          </div>
        </>
      )}
    </div>
  )
}
