import { AccountSwitch } from '@db/model'
import { v4 as uuidv4 } from 'uuid'

import { AccountSwitchType } from '@shared/common/types'

export function handleUpdateDataListAccountSwitch(
  dataAccountInfo: AccountSwitchType[],
  platformName: string
) {
  AccountSwitch.deleteMany({ platformName: platformName })

  const updatedDataAccountInfo = dataAccountInfo?.map(({ id, ...account }) => ({
    id: uuidv4(),
    ...account,
    platformName: platformName
  }))

  AccountSwitch.insertMany(updatedDataAccountInfo)
}
