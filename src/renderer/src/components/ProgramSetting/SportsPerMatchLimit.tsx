import { useCallback, useContext, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle } from 'lucide-react'

import { PerMatchLimitSettingContext } from '@renderer/context/PerMatchLimitSettingContext'
import { validateAndUpdateData } from '@renderer/lib/validateAndUpdateData'

import { SettingPerMatchLimitType } from '@shared/common/types'

import { Button } from '../ui/button'
import { InputNumber } from '../ui/input-number'
import { Label } from '../ui/label'
import { RadioGroup, RadioGroupItem } from '../ui/radio-group'
import { SwitchCustom } from '../ui/switch'
import SportsDataTable, { GameData } from './components/SportsDataTable'

export default function SportsPerMatchLimit() {
  const { t } = useTranslation('main')
  const { t: tc } = useTranslation('common')
  const context = useContext(PerMatchLimitSettingContext)
  const [showSaveSuccess, setShowSaveSuccess] = useState(false)
  const [messageSuccess, setMessageSuccess] = useState<string | null>(null)
  if (!context) return null

  const {
    showDisable,
    setShowDisable,
    listPlatform,
    setListPlatform,
    selectedPlatform,
    setSelectedPlatform
  } = context

  const [data, setData] = useState<GameData[]>([])

  const updatePlatform = useCallback(
    (update: Partial<SettingPerMatchLimitType>) => {
      setListPlatform({ ...selectedPlatform, ...update })
      setSelectedPlatform({ ...selectedPlatform, ...update })
    },
    [selectedPlatform, setListPlatform, setSelectedPlatform]
  )

  const handleRadioGroupChangeLimitMethod = useCallback(
    (value: string) => updatePlatform({ limitMethod: value }),
    [updatePlatform]
  )

  const handleRadioGroupChangeLimitType = useCallback(
    (value: string) => updatePlatform({ limitType: value }),
    [updatePlatform]
  )

  const handleInputChange = useCallback(
    (field: 'totalAmount' | 'totalCount') => (value: number | string) =>
      updatePlatform({ [field]: String(value) }),
    [updatePlatform]
  )

  const handlePlatformClick = useCallback(
    (platform: SettingPerMatchLimitType) => setSelectedPlatform(platform),
    [setSelectedPlatform]
  )

  const handleCancel = () => {
    window.history.back()
  }

  useEffect(() => {
    if (!selectedPlatform?.namePlatform || selectedPlatform.namePlatform === 'Per-Match Details') {
      return
    }

    let interval: NodeJS.Timeout | null = null
    let isMounted = true

    const fetchData = async () => {
      try {
        const data = await window.electron?.ipcRenderer?.invoke(
          'PerMatchLimitDetailPlatform',
          selectedPlatform.namePlatform
        )

        if (isMounted && data) {
          setData(data)
        }
      } catch (error) {
        if (isMounted) {
          console.error('Error fetching data:', error)
        }
      }
    }

    fetchData()
    interval = setInterval(fetchData, 1000)

    return () => {
      isMounted = false
      if (interval) {
        clearInterval(interval)
        interval = null
      }
    }
  }, [selectedPlatform])

  const handleSave = () => {
    const updatedListPlatform = listPlatform.map(validateAndUpdateData)
    window.electron.ipcRenderer.send('CloseSportsBookPerMatchLimitSetting', {
      enable: +showDisable,
      listPlatform: updatedListPlatform
    })
    setShowSaveSuccess(true)
    setMessageSuccess(tc('save_success'))
    setTimeout(() => {
      setShowSaveSuccess(false)
    }, 1500)
  }

  return (
    <div className="flex flex-col h-full min-h-0  ">
      <div className="flex-1 overflow-auto min-h-0  py-2 custom-scrollbar ">
        <div className="min-w-[1000px] ">
          <div className="grid grid-cols-3 mb-4 overflow-hidden">
            <div className="flex-4 block flex-shrink-0">
              <div className=" rounded-tl-lg rounded-bl-lg border-y border-l border-r border-border-default overflow-hidden">
                <div className="flex items-center pl-4 h-[47px] font-bold text-sm bg-[#FAFAFA] border-b border-border-default whitespace-nowrap">
                  {t('sportsbook')}
                </div>

                <div
                  className={`overflow-y-auto h-[230px] ${!showDisable ? 'pointer-events-none' : ''}`}
                >
                  {listPlatform.map((platform) => (
                    <div
                      key={platform.id}
                      className={`px-2 h-[47px] flex items-center text-sm cursor-pointer whitespace-nowrap border-b border-border-default  hover:bg-hover-default/50
                        ${
                          showDisable
                            ? selectedPlatform.id === platform.id
                              ? `bg-hover-default/50 font-semibold`
                              : ''
                            : `opacity-50 cursor-not-allowed`
                        }`}
                      onClick={() => handlePlatformClick(platform)}
                    >
                      {platform.namePlatform}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-span-2 flex flex-col gap-4 w-full relative border border-l-transparent rounded-tr-lg rounded-br-lg border-border-default">
              <div className="flex justify-between w-full h-[47px] items-center overflow-hidden  bg-[#FAFAFA] border-b  border-border-default">
                <div className="whitespace-nowrap font-bold text-sm pl-4">
                  {t('per_match_limit')}
                </div>
                <div className="flex-shrink-0 ml-[352px] flex items-center mr-4">
                  <SwitchCustom
                    checked={showDisable}
                    onCheckedChange={setShowDisable}
                    className="text-sm"
                  />
                </div>
              </div>

              <div className="flex w-full text-sm  font-semibold overflow-hidden ">
                <div className="w-[200px] flex-1 whitespace-nowrap pl-4">
                  <div>{t('limit_method')}</div>
                </div>
                <div className="w-[500px] overflow-hidden">
                  <RadioGroup
                    className="w-full"
                    value={selectedPlatform.limitMethod}
                    onValueChange={handleRadioGroupChangeLimitMethod}
                    disabled={!showDisable}
                  >
                    <div className="flex items-center  space-x-2">
                      <RadioGroupItem value="TeamName" id="TeamName" disabled={!showDisable} />
                      <Label htmlFor="TeamName" className="whitespace-nowrap text-sm font-medium">
                        {t('team_name')}
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              </div>

              <div className="flex w-full overflow-hidden text-sm  font-semibold ">
                <div className="w-[200px] flex-1 whitespace-nowrap pl-4">
                  <div>{t('limit_type')}</div>
                </div>
                <div className="w-[500px] flex-shrink-0 overflow-hidden">
                  <RadioGroup
                    className="w-full grid gap-4"
                    value={selectedPlatform.limitType}
                    onValueChange={handleRadioGroupChangeLimitType}
                    disabled={!showDisable}
                  >
                    <div className="flex items-center space-x-4 overflow-hidden">
                      <div className="flex items-center space-x-2 w-[230px] flex-shrink-0">
                        <RadioGroupItem
                          value="TotalAmount"
                          id="TotalAmount"
                          disabled={!showDisable}
                        />
                        <Label
                          htmlFor="TotalAmount"
                          className="whitespace-nowrap text-sm font-medium"
                        >
                          {t('limit_by_total_amount')}
                        </Label>
                      </div>
                      <div className="flex-1 pr-4">
                        <InputNumber
                          precision={0}
                          min={0}
                          step={100}
                          value={Number(selectedPlatform.totalAmount)}
                          onChange={(value) => handleInputChange('totalAmount')(value || 0)}
                          disabled={!showDisable || selectedPlatform.limitType !== 'TotalAmount'}
                          className="w-full "
                        />
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 overflow-hidden">
                      <div className="flex items-center space-x-2 w-[230px] flex-shrink-0">
                        <RadioGroupItem
                          value="TotalCount"
                          id="TotalCount"
                          disabled={!showDisable}
                        />
                        <Label
                          htmlFor="TotalCount"
                          className="whitespace-nowrap text-sm font-medium"
                        >
                          {t('limit_by_total_count')}
                        </Label>
                      </div>
                      <div className=" flex-1  pr-4">
                        <InputNumber
                          precision={0}
                          min={0}
                          step={1}
                          value={Number(selectedPlatform.totalCount)}
                          onChange={(value) => handleInputChange('totalCount')(value || 0)}
                          disabled={!showDisable || selectedPlatform.limitType !== 'TotalCount'}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </RadioGroup>
                </div>
              </div>
            </div>
          </div>

          <div className=" w-full flex-grow overflow-hidden">
            <SportsDataTable
              title={`${selectedPlatform.namePlatform}`}
              total={data.length}
              showScroll={true}
              showSaveReport={true}
              data={(data.length > 0 ? data : []) as GameData[]}
              enableHorizontalScroll={true}
              maxHeight="max-h-[500px]"
            />
          </div>
        </div>
      </div>

      {/* Fixed footer */}
      <div className="h-[53px] flex justify-end space-x-2 py-3 px-5 overflow-hidden flex-shrink-0 border-t border-border-default bg-layout-color">
        <Button
          variant="bordered-white"
          className="text-text-default bg-white border-border-default hover:border-gray-400  px-3 py-1.5 w-32"
          onClick={handleCancel}
        >
          {tc('cancel')}
        </Button>
        <Button onClick={handleSave} className="px-3 py-1.5 w-32 text-white">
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
