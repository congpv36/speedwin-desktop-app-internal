/* eslint-disable @typescript-eslint/no-explicit-any */
import { SwitchWorkerFn } from '@shared/main/types'

import { getTicket_1XBET } from './1XBet/actions/getTicket'
import { placeBet_1XBet } from './1XBet/actions/placeBet'
import createWorkerCrawl1XBet from './1XBet/workerCrawl?nodeWorker'
import createWorkerLogin1XBet from './1XBet/workerLogin?nodeWorker'
import createWorkerCrawl3IN1Bet from './3In1bet/workerCrawl?nodeWorker'
import createWorkerLogin3IN1Bet from './3In1bet/workerLogin?nodeWorker'
import createWorkerCrawlDafaBet from './DafaBet/workerCrawl?nodeWorker'
import createWorkerLoginDafaBet from './DafaBet/workerLogin?nodeWorker'
import createWorkerCrawlFishBet88 from './FishBet88/workerCrawl?nodeWorker'
import createWorkerLoginFishBet88 from './FishBet88/workerLogin?nodeWorker'
import createWorkerCrawlPinnacle from './Pinnacle/workerCrawl?nodeWorker'
import createWorkerLoginPinnacle from './Pinnacle/workerLogin?nodeWorker'
import createWorkerCrawlPs3838 from './Ps3838/workerCrawl?nodeWorker'
import createWorkerLoginPs3838 from './Ps3838/workerLogin?nodeWorker'
import createWorkerCrawlSbobet from './Sbobet/workerCrawl?nodeWorker'
import createWorkerLoginSbobet from './Sbobet/workerLogin?nodeWorker'
import createWorkerCrawlSingBet from './SingBet/workerCrawl?nodeWorker'
import createWorkerLoginSingBet from './SingBet/workerLogin?nodeWorker'
import createWorkerCrawlViva88 from './Viva88/workerCrawl?nodeWorker'
import createWorkerLoginViva88 from './Viva88/workerLogin?nodeWorker'
import createWorkerCrawlWbet from './Wbet/workerCrawl?nodeWorker'
import createWorkerLoginWbet from './Wbet/workerLogin?nodeWorker'

import { startWorkerSwitch1XBet } from '@/worker/platform/1XBet/actions/startWorkerSwitch'
import { getTicket_3in1Bet } from '@/worker/platform/3In1bet/actions/getTicket'
import { placeBet_3in1Bet } from '@/worker/platform/3In1bet/actions/placeBet'
import { startWorkerSwitch3In1Bet } from '@/worker/platform/3In1bet/actions/startWorkerSwitch'
import { getTicket_DafaBet } from '@/worker/platform/DafaBet/actions/getTicket'
import { placeBet_DafaBet } from '@/worker/platform/DafaBet/actions/placeBet'
import { startWorkerSwitchDafaBet } from '@/worker/platform/DafaBet/actions/startWorkerSwitch'
import { getTicket_FishBet88 } from '@/worker/platform/FishBet88/actions/getTicket'
import { placeBet_FishBet88 } from '@/worker/platform/FishBet88/actions/placeBet'
import { startWorkerSwitchFishBet88 } from '@/worker/platform/FishBet88/actions/startWorkerSwitch'
import { getTicket_Pinnacle } from '@/worker/platform/Pinnacle/actions/getTicket'
import { placeBet_Pinnacle } from '@/worker/platform/Pinnacle/actions/placeBet'
import { startWorkerSwitchPinnacle } from '@/worker/platform/Pinnacle/actions/startWorkerSwitch'
import { getTicket_Ps3838 } from '@/worker/platform/Ps3838/actions/getTicket'
import { placeBet_Ps3838 } from '@/worker/platform/Ps3838/actions/placeBet'
import { startWorkerSwitchPs3838 } from '@/worker/platform/Ps3838/actions/startWorkerSwitch'
import { getTicket_Sbobet } from '@/worker/platform/Sbobet/actions/getTicket'
import { placeBet_Sbobet } from '@/worker/platform/Sbobet/actions/placeBet'
import { startWorkerSwitchSbobet } from '@/worker/platform/Sbobet/actions/startWorkerSwitch'
import { getTicket_SingBet } from '@/worker/platform/SingBet/actions/getTicket'
import { placeBet_SingBet } from '@/worker/platform/SingBet/actions/placeBet'
import { startWorkerSwitchSingBet } from '@/worker/platform/SingBet/actions/startWorkerSwitch'
import { getTicket_Viva88Bet } from '@/worker/platform/Viva88/actions/getTicket'
import { placeBet_Viva88Bet } from '@/worker/platform/Viva88/actions/placeBet'
import { startWorkerSwitchViva } from '@/worker/platform/Viva88/actions/startWorkerSwitch'
import { getTicket_WBet } from '@/worker/platform/Wbet/actions/getTicket'
import { placeBet_WBet } from '@/worker/platform/Wbet/actions/placeBet'
import { startWorkerSwitchWBet } from '@/worker/platform/Wbet/actions/startWorkerSwitch'

export const PLATFORM = {
  VIVA88BET: 'Viva88Bet',
  SBOBET: 'Sbobet',
  WBET: 'WBet',
  '3IN1BET': '3in1Bet',
  PS3838: 'Ps3838',
  '1XBET': '1XBet',
  SINGBET: 'SingBet',
  DAFABET: 'DafaBet',
  FISHBET88: 'FishBet88',
  PINNACLE: 'Pinnacle'
} as const

type CreateWorkerFn = typeof createWorkerLoginPs3838
type TicketFn = (...args: any[]) => Promise<any>
type PlaceBetFn = (...args: any[]) => Promise<any>

interface PlatformDefinition {
  tableName: string
  worker?: SwitchWorkerFn
  login?: CreateWorkerFn
  crawl?: CreateWorkerFn
  getTicket?: TicketFn
  placeBet?: PlaceBetFn
}

const PLATFORM_DEFINITIONS: Record<string, PlatformDefinition> = {
  [PLATFORM.VIVA88BET]: {
    tableName: PLATFORM.VIVA88BET,
    worker: startWorkerSwitchViva,
    login: createWorkerLoginViva88,
    crawl: createWorkerCrawlViva88,
    getTicket: getTicket_Viva88Bet,
    placeBet: placeBet_Viva88Bet
  },
  [PLATFORM.SBOBET]: {
    tableName: PLATFORM.SBOBET,
    worker: startWorkerSwitchSbobet,
    login: createWorkerLoginSbobet,
    crawl: createWorkerCrawlSbobet,
    getTicket: getTicket_Sbobet,
    placeBet: placeBet_Sbobet
  },
  [PLATFORM.WBET]: {
    tableName: PLATFORM.WBET,
    worker: startWorkerSwitchWBet,
    login: createWorkerLoginWbet,
    crawl: createWorkerCrawlWbet,
    getTicket: getTicket_WBet,
    placeBet: placeBet_WBet
  },
  [PLATFORM['3IN1BET']]: {
    tableName: 'IIIin1Bet',
    worker: startWorkerSwitch3In1Bet,
    login: createWorkerLogin3IN1Bet,
    crawl: createWorkerCrawl3IN1Bet,
    getTicket: getTicket_3in1Bet,
    placeBet: placeBet_3in1Bet
  },
  [PLATFORM.PS3838]: {
    tableName: PLATFORM.PS3838,
    worker: startWorkerSwitchPs3838,
    login: createWorkerLoginPs3838,
    crawl: createWorkerCrawlPs3838,
    getTicket: getTicket_Ps3838,
    placeBet: placeBet_Ps3838
  },
  [PLATFORM['1XBET']]: {
    tableName: 'IXBET',
    worker: startWorkerSwitch1XBet,
    login: createWorkerLogin1XBet,
    crawl: createWorkerCrawl1XBet,
    getTicket: getTicket_1XBET,
    placeBet: placeBet_1XBet
  },
  [PLATFORM.SINGBET]: {
    tableName: PLATFORM.SINGBET,
    worker: startWorkerSwitchSingBet,
    login: createWorkerLoginSingBet,
    crawl: createWorkerCrawlSingBet,
    getTicket: getTicket_SingBet,
    placeBet: placeBet_SingBet
  },
  [PLATFORM.DAFABET]: {
    tableName: PLATFORM.DAFABET,
    worker: startWorkerSwitchDafaBet,
    login: createWorkerLoginDafaBet,
    crawl: createWorkerCrawlDafaBet,
    getTicket: getTicket_DafaBet,
    placeBet: placeBet_DafaBet
  },
  [PLATFORM.FISHBET88]: {
    tableName: PLATFORM.FISHBET88,
    worker: startWorkerSwitchFishBet88,
    login: createWorkerLoginFishBet88,
    crawl: createWorkerCrawlFishBet88,
    getTicket: getTicket_FishBet88,
    placeBet: placeBet_FishBet88
  },
  [PLATFORM.PINNACLE]: {
    tableName: PLATFORM.PINNACLE,
    worker: startWorkerSwitchPinnacle,
    login: createWorkerLoginPinnacle,
    crawl: createWorkerCrawlPinnacle,
    getTicket: getTicket_Pinnacle,
    placeBet: placeBet_Pinnacle
  }
}

const definitionEntries = Object.entries(PLATFORM_DEFINITIONS)

export const TABLE_NAME_BY_PLATFORM: Record<string, string> = Object.fromEntries(
  definitionEntries.map(([platform, def]) => [platform, def.tableName])
)

export const WORKER_MAP: Record<string, SwitchWorkerFn> = Object.fromEntries(
  definitionEntries
    .filter(([, def]) => def.worker)
    .map(([platform, def]) => [platform, def.worker as SwitchWorkerFn])
)

export const PLATFORM_CONFIG: Record<string, { login: CreateWorkerFn; crawl: CreateWorkerFn }> =
  Object.fromEntries(
    definitionEntries
      .filter(([, def]) => def.login && def.crawl)
      .map(([platform, def]) => [
        platform,
        { login: def.login as CreateWorkerFn, crawl: def.crawl as CreateWorkerFn }
      ])
  )

export const PLATFORM_SERVICES: Record<string, { getTicket: TicketFn; placeBet: PlaceBetFn }> =
  Object.fromEntries(
    definitionEntries
      .filter(([, def]) => def.getTicket && def.placeBet)
      .map(([platform, def]) => [
        platform,
        { getTicket: def.getTicket as TicketFn, placeBet: def.placeBet as PlaceBetFn }
      ])
  )
