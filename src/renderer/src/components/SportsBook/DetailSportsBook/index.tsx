import React from 'react'
import { useEffect, useState } from 'react'

import { NotificationError } from '@renderer/components/NotificationPopup/NotificationError'
import AccountPlatform from '@renderer/components/SportsBook/DetailSportsBook/AccountPlatform'
import AddAccount from '@renderer/components/SportsBook/DetailSportsBook/AddAccount'
import DeylaySec from '@renderer/components/SportsBook/DetailSportsBook/DelaySec'
import DeletePlatform from '@renderer/components/SportsBook/DetailSportsBook/DeletePlatform'
import HeaderListAccount from '@renderer/components/SportsBook/DetailSportsBook/HeaderListAccount'
import QuickActionsPlatform from '@renderer/components/SportsBook/DetailSportsBook/QuickActions'
import ExclamationTriangle from '@renderer/icons/exclamation-triangle'
import Minus from '@renderer/icons/minus'
import Plus02 from '@renderer/icons/plus02'

import { DataPlatformType } from '@shared/common/types'

interface DetailSportsBookProps {
  sportsBook: DataPlatformType
}

const DetailSportsBook: React.FC<DetailSportsBookProps> = ({ sportsBook }) => {
  const [inputs, setInputs] = useState({
    delayNormal: sportsBook.delayNormal,
    delaySameGame: sportsBook.delaySameGame,
    switchIntervalSetting_from: sportsBook.switchIntervalSetting_from,
    switchIntervalSetting_to: sportsBook.switchIntervalSetting_to,
    switchIntervalSettingMinutes: sportsBook.switchIntervalSettingMinutes,
    accountSwitchSettingOFF: sportsBook.accountType,
    switchAccountSetting: sportsBook.switchAccountSetting
  })

  const storageKey = `platform-collapse-${sportsBook.platform}`

  const [isOpen, setIsOpen] = useState(() => {
    const saved = localStorage.getItem(storageKey)
    return saved !== null ? JSON.parse(saved) : true
  })

  const handleToggle = () => {
    const newValue = !isOpen

    setIsOpen(newValue)
    localStorage.setItem(storageKey, JSON.stringify(newValue))
  }

  const [delayLogin, setDelayLogin] = useState(null)

  const [showAlertError, setShowAlertError] = useState(false)
  const [settingOff, setSettingOff] = useState<string>('')

  useEffect(() => {
    const DelayLogin = (_, { platform, delayLogin }) => {
      if (sportsBook.platform == platform) {
        setDelayLogin(delayLogin === 0 ? null : delayLogin)
      }
    }

    window.electron.ipcRenderer.on('DelayLogin', DelayLogin)

    return () => {
      window.electron.ipcRenderer.removeAllListeners('DelayLogin')
    }
  }, [])

  useEffect(() => {
    fetchSettingSwitch()
  }, [sportsBook])

  const fetchSettingSwitch = async () => {
    const data = await window.electron.ipcRenderer.invoke(
      'DataSwitchIntervalSetting',
      sportsBook.platform
    )
    if (data) {
      setSettingOff(data.switchAccountSetting)
      if (data.switchAccountSetting == 'on') {
        setInputs({ ...inputs, switchIntervalSettingMinutes: data.switchIntervalSettingMinutes })
        window.electron.ipcRenderer.send('switchIntervalSetting', sportsBook.platform, data, true)
      } else {
        window.electron.ipcRenderer.send('switchIntervalSetting', sportsBook.platform, data, false)
      }
    }
  }

  const handleInputChange = (key: keyof typeof inputs, value: string) => {
    let cleanValue = value.replace(/\D/g, '')

    if (/^0+$/.test(cleanValue)) {
      cleanValue = '0'
    } else {
      cleanValue = cleanValue.replace(/^0+/, '')
    }

    setInputs((prev) => ({
      ...prev,
      [key]: cleanValue
    }))

    window.electron.ipcRenderer.send('UpdateDelaySec_Platform', {
      platform: sportsBook.platform,
      dataUpdate: { [key]: cleanValue }
    })
  }

  const handleAddAccount = () => {
    if (sportsBook.accounts.length === 300) {
      setShowAlertError(true)
      return
    }

    window.electron.ipcRenderer.send('AddAccountPlatForm', {
      platformName: sportsBook.platform,
      loginURL: sportsBook.url
    })
  }

  return (
    <div className="w-full flex-1">
      <div className="flex rounded-t-md items-center ">
        <div className="flex-1">
          <div className="flex h-[42px]  border-b border-border-default">
            <p className="flex-1 text-sm flex items-center font-bold p-[16px]">
              {sportsBook.platform}
            </p>

            <div className="flex justify-center items-center mr-5">
              <button
                onClick={handleToggle}
                className="text-[18px] font-bold w-[24px] h-[24px] flex items-center justify-center hover:bg-muted rounded"
              >
                {isOpen ? <Minus /> : <Plus02 />}
              </button>
            </div>
          </div>

          {isOpen && (
            <div>
              <div className="flex h-[42px] px-[15px]  items-center justify-between rounded-t-[11px] border-b border-border-default">
                <DeylaySec
                  sportsBook={sportsBook}
                  inputs={inputs}
                  delayLogin={delayLogin}
                  settingOff={settingOff}
                  handleInputChange={handleInputChange}
                />
                <div className="flex items-center gap-[12px]">
                  <QuickActionsPlatform sportsBook={sportsBook} />
                  <AddAccount handleAddAccount={handleAddAccount} sportsBook={sportsBook} />
                  <DeletePlatform sportsBook={sportsBook} />
                </div>
              </div>

              <HeaderListAccount />

              <div>
                {sportsBook.accounts &&
                  sportsBook.accounts.length > 0 &&
                  sportsBook.accounts.map((account, index) => (
                    <AccountPlatform
                      key={account.id}
                      account={account}
                      index={index}
                      highlight={sportsBook.hight_account}
                    />
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <NotificationError
        showAlertDialog={showAlertError}
        setShowAlertDialog={setShowAlertError}
        title="Notification"
        messageError="Account addition limit reached"
        ReactElement={<ExclamationTriangle className="size-11 text-[#FF8C00] mr-1" />}
      />
    </div>
  )
}

export default React.memo(DetailSportsBook)
