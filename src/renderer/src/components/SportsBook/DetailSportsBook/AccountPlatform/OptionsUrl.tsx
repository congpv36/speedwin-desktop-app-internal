import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

import { useAccountUpdate } from '@renderer/context/AccountContext'

import { AccountType, PlatformUrlType } from '@shared/common/types'

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

const OptionsUrl = ({ account }: { account: AccountType }) => {
  const updateData = useAccountUpdate()

  const { id: sportsBookId } = useParams()

  const [urls, setUrls] = useState<PlatformUrlType[]>([])
  const [value, setValue] = useState<string>(account.loginURL)

  const [selectedUrl, setSelectedUrl] = useState<PlatformUrlType | null>(null)

  useEffect(() => {
    window.electron.ipcRenderer.invoke('GetUrl', account.platformName).then(setUrls)
  }, [account.platformName])

  useEffect(() => {
    if (updateData?.id === account.id) {
      if (updateData.loginURL !== account.loginURL) setValue(updateData.loginURL)
    }
  }, [updateData])

  useEffect(() => {
    if (selectedUrl) {
      window.electron.ipcRenderer.send('UpdateUrlAccount', {
        accountId: account.id,
        platformName: account.platformName,
        selectedUrl: selectedUrl.url,
        sportsBookId
      })
    }
  }, [selectedUrl, sportsBookId])

  return (
    <div>
      <Select
        value={value}
        onValueChange={(val) => {
          const selected = urls.find((u) => u.url === val) ?? null
          setValue(val)
          setSelectedUrl(selected)
        }}
      >
        <SelectTrigger className="min-h-[25px] max-h-[25px] border-none pr-1 ">
          <span className="block truncate text-[11.3px]">
            <SelectValue placeholder={String(account.loginURL)} />
          </span>
        </SelectTrigger>

        <SelectContent className=" w-full max-h-60 overflow-y-auto border-border-default">
          <SelectGroup className="bg-white ">
            {urls.map((url) => (
              <SelectItem key={url.id} value={url.url} className="py-[1px] text-[11.3px]">
                {url.url}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}

export default OptionsUrl
