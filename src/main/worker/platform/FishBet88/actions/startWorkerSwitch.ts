import { Worker } from 'worker_threads'

import { BrowserWindow } from 'electron'

import { SportsBook } from '@shared/common/types'

import createWorkerSwitchAccount from '../workerSwitchAccount?nodeWorker'

import { enqueueWorker } from '@/worker'
import {
  UpdateAccountByPlatFormSwitch,
  UpdateAccountSwitchByPlatFormSwitch
} from '@/worker/lib/getAccountListByFlatform'

let workerSwitchAccount: Worker | null = null

export async function startWorkerSwitchFishBet88(
  platformName: string,
  mainWindow: BrowserWindow,
  data: SportsBook,
  isOn: boolean
) {
  if (isOn) {
    if (!workerSwitchAccount) {
      workerSwitchAccount = createWorkerSwitchAccount({ workerData: 'worker' })

      setTimeout(
        () => {
          workerSwitchAccount?.postMessage({
            action: 'Start',
            data: {
              platformName: platformName,
              valueSwitch: data
            }
          })
        },
        Number(data.switchIntervalSettingMinutes) * 60 * 1000
      )

      workerSwitchAccount.on('message', (msg) => {
        if (msg.accountResult1) {
          UpdateAccountByPlatFormSwitch(msg.accountResult1)
          UpdateAccountSwitchByPlatFormSwitch(msg.accountResult2, platformName)

          if (msg.accountResult1.checkBoxAutoLogin === 1) {
            enqueueWorker(msg.accountResult1, mainWindow)
          }

          if (!mainWindow.isDestroyed()) {
            mainWindow.webContents.send('DataUpdateSwitch', msg.accountResult1)
          }
        }
      })

      workerSwitchAccount.on('exit', (code) => {
        console.log('Exit WorkerSwitchAccount FishBet88...', code)
        workerSwitchAccount = null
      })

      workerSwitchAccount.on('error', (error) => {
        console.error('WorkerSwitchAccount FishBet88 error:', error)
      })
    }
  } else {
    if (workerSwitchAccount) {
      workerSwitchAccount.terminate()
      workerSwitchAccount = null
      console.log('WorkerSwitchAccount FishBet88 đã bị tắt.')
    }
  }
}
