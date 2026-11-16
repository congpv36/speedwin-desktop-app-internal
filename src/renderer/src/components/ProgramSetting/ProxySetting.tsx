import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle } from 'lucide-react'

import { SettingType } from '@shared/common/types'

import { Button } from '../ui/button'
import { Input } from '../ui/input'

export default function ProxySetting() {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const [focusedInput, setFocusedInput] = useState<string | null>('ipAddress')
  const [showSaveSuccess, setShowSaveSuccess] = useState(false)
  const [messageSuccess, setMessageSuccess] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    ipAddress: '',
    port: '0',
    username: '',
    password: ''
  })

  const firstInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (firstInputRef.current) {
      firstInputRef.current.focus()
    }
  }, [])

  useEffect(() => {
    const fetchData = async () => {
      const data = (await window.electron.ipcRenderer.invoke('GetDataSetting')) as SettingType[]
      if (data.length > 0) {
        setFormData({
          ipAddress: data[0].ipAddress,
          port: data[0].port,
          username: data[0].username,
          password: data[0].password
        })
      }
    }

    fetchData()

    return () => {
      window.electron.ipcRenderer.removeAllListeners('GetDataSetting')
    }
  }, [])

  const handleOk = () => {
    window.electron.ipcRenderer.send('UpdateDataProxyServerSettingsGeneral', formData)

    setShowSaveSuccess(true)
    setMessageSuccess(tc('save_success'))
    setTimeout(() => {
      setShowSaveSuccess(false)
    }, 1500)
  }

  const handleCancel = () => {
    window.history.back()
  }

  return (
    <div className=" flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-auto min-h-0 py-2 custom-scrollbar">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-1 gap-4 overflow-hidden">
            <div className="flex flex-col space-y-6 pl-0">
              <div className="flex overflow-hidden">
                <div className="min-w-[200px] flex-shrink-0 text-base font-semibold whitespace-nowrap">
                  {t('proxy_server_settings')}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 mb-4 overflow-hidden">
            <div className="flex flex-col space-y-8 ">
              <div className="flex  border-t  border-b pb-2 pt-8 border-border-default overflow-hidden">
                <div className=" min-w-[100px] text-sm font-semibold flex-shrink-0 whitespace-nowrap w-[300px]">
                  {t('ip_address')}
                </div>
                <div className=" flex justify-center">
                  <div className="w-[400px] flex-shrink-0 flex-1">
                    <Input
                      ref={firstInputRef}
                      value={formData.ipAddress}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, ipAddress: e.target.value }))
                      }
                      onFocus={() => setFocusedInput('ipAddress')}
                      onBlur={() => setFocusedInput(null)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex border-b pb-2 border-border-default  overflow-hidden">
                <div className=" min-w-[100px] whitespace-nowrap text-sm font-semibold w-[300px]">
                  {t('port')}
                </div>
                <div className="flex justify-center">
                  <div className="w-[400px] flex-1">
                    <Input
                      value={formData.port}
                      onChange={(e) => setFormData((prev) => ({ ...prev, port: e.target.value }))}
                      onFocus={() => setFocusedInput('port')}
                      onBlur={() => setFocusedInput(null)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex border-b pb-2 border-border-default  overflow-hidden">
                <div className="min-w-[100px] flex-shrink-0 whitespace-nowrap text-sm font-semibold w-[300px]">
                  {t('username_proxy')}
                </div>
                <div className=" flex justify-center">
                  <div className="w-[400px] flex-shrink-0 flex-1">
                    <Input
                      value={formData.username}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, username: e.target.value }))
                      }
                      onFocus={() => setFocusedInput('username')}
                      onBlur={() => setFocusedInput(null)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex border-b pb-2 border-border-default  overflow-hidden">
                <div className="min-w-[100px] whitespace-nowrap text-sm font-semibold w-[300px]">
                  {t('password_proxy')}
                </div>
                <div className=" flex justify-center ">
                  <div className="w-[400px] flex-shrink-0 ">
                    <Input
                      value={formData.password}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, password: e.target.value }))
                      }
                      onFocus={() => setFocusedInput('password')}
                      onBlur={() => setFocusedInput(null)}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="h-[53px] flex justify-end space-x-2 py-3 px-5 overflow-hidden flex-shrink-0 border-t border-border-default">
        <Button
          variant="bordered-white"
          className="text-text-default bg-white border-border-default hover:border-gray-400 px-3 py-1.5 w-32"
          onClick={handleCancel}
        >
          {tc('cancel')}
        </Button>
        <Button onClick={handleOk} className="whitespace-nowrap flex-shrink-0 w-32">
          {tc('save')}
        </Button>
      </div>

      {showSaveSuccess && (
        <div className="fixed top-[5%] right-[2%] bg-green-500 text-white px-4 py-2 rounded-md shadow-lg flex items-center z-50 animate-pulse">
          <CheckCircle className="w-5 h-5 mr-2" />
          <span>{messageSuccess}</span>
        </div>
      )}
    </div>
  )
}
