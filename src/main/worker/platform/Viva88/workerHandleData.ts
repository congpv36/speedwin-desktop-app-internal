/* eslint-disable @typescript-eslint/no-explicit-any */
import { parentPort } from 'worker_threads'

import Model, {
  createModel,
  EventViva88,
  IndexViva88,
  LeagueViva88,
  NameLeague,
  Setting
} from '@db/model'
import dataCrawlByPlatformSchema from '@db/schema/dataCrawlByPlatform'
import { EventViva88Type } from '@db/schema/eventViva88'
import { LeagueViva88Type } from '@db/schema/leagueViva88'
import { SettingSchemaType } from '@db/schema/setting'

import { CONVERT_HDP, GAME_TYPES, MARKET_TYPES } from '@shared/common/constants'
import { SPREAD, TOTAL } from '@shared/common/constants'
import { DataCrawlType, NameLeagueType } from '@shared/common/types'

import { filterRecordsByMarket } from '@/worker/lib/filterRecordsByMarket'
import { findStandardTeam } from '@/worker/lib/findStandardTeam'
import { toPositiveNumber } from '@/worker/lib/toPositiveNumber'
import { PLATFORM } from '@/worker/platform/platform.config'

type FieldMap = Record<string, number>
type RowInfo = Record<string, any>
type GameType = SettingSchemaType['gameType']

const BATCH_SIZE = 50
const TARGET_KEYS = [
  'matchid',
  'leagueid',
  'leaguenameen',
  'hteamnameen',
  'ateamnameen',
  'oddsstatus',
  'livehomescore',
  'liveawayscore',
  'isht',
  'bettype',
  'kickofftime',
  'liveperiod',
  'livetimer',
  'oddsid',
  'hdp1',
  'hdp2',
  'parenttypeid',
  'odds1a',
  'odds2a'
]
const REQUIRED_TICKET_FIELDS = [
  'idLeague',
  'nameLeague',
  'idEvent',
  'nameHome',
  'nameAway',
  'altLineId',
  'hdp_point',
  'home_over',
  'away_under'
]

const BOOKING_LEAGUE_REGEX = /\s*-\s*BOOKINGS?\s*$/i
const BOOKING_TEAM_REGEX = /\s*\(?\s*Total Bookings?\s*\)?\s*$/i

const FIRST_BOOKING_TEAM_REGEX = /\s*1st\s+Bookings?\s*$/i

const port = parentPort
if (!port) throw new Error('IllegalState')

port.on('message', ({ data }) => {
  if (!data) return

  handleData(data)
})

function handleData(data: any) {
  const Viva88Bet = createModel(PLATFORM.VIVA88BET, dataCrawlByPlatformSchema)
  const dataSetting = Setting.findAll() as SettingSchemaType[]
  const gameType = dataSetting[0].gameType

  const [type, message, content] = JSON.parse(data.substring(2))
  if (type !== 'm' || !message || !content) return

  try {
    const fieldMap = resolveFieldMap(content)
    const reverseMap = createReverseMap(fieldMap)

    processLeagueRows(content, reverseMap)
    processMatchRows(content, reverseMap, gameType, Viva88Bet)
    processOddsRows(content, reverseMap, gameType, Viva88Bet)
    processDeleteRows(content, Viva88Bet)
  } catch (error) {
    console.log(error)
  }
}

function resolveFieldMap(content: any[]): FieldMap {
  const fieldMap: FieldMap = {}

  for (const row of content) {
    if (row[0] === 'f' && typeof row[1] === 'number' && Array.isArray(row[2])) {
      const fieldGroup = row[1]
      const fieldNames = row[2]

      for (const key of TARGET_KEYS) {
        const index = fieldNames.indexOf(key)
        if (index !== -1) {
          fieldMap[key] = fieldGroup + index
        }
      }

      if (TARGET_KEYS.every((key) => key in fieldMap)) {
        IndexViva88.deleteAll()
      }
    }
  }

  if (Object.keys(fieldMap).length > 0) {
    IndexViva88.create(fieldMap)
    return fieldMap
  }

  const newest = IndexViva88.getNewest()
  return newest ? (({ id, ...rest }) => rest)(newest) : {}
}

function extractRowInfo(row: any[], reverseMap: Record<number, string>): RowInfo {
  const info: RowInfo = {}
  for (let i = 0; i < row.length; i += 2) {
    const matchKey = reverseMap[row[i]]
    if (matchKey) {
      info[matchKey] = row[i + 1]
    }
  }
  return info
}

function computeHdpPoint(matchInfo: RowInfo): number {
  const isSpread = matchInfo.parenttypeid === 1 || matchInfo.parenttypeid === 7
  if (isSpread) {
    return matchInfo.hdp1 !== 0 ? -matchInfo.hdp1 : matchInfo.hdp2
  }
  return matchInfo.hdp1 !== 0 ? matchInfo.hdp1 : -matchInfo.hdp1
}

function processLeagueRows(content: any[], reverseMap: Record<number, string>) {
  const dataLeagueViva88bet = NameLeague.findAll({
    platform: PLATFORM.VIVA88BET
  }) as NameLeagueType[]

  for (const row of content) {
    if (row[1] !== 'l') continue

    const leagueInfo = extractRowInfo(row, reverseMap)

    const hasCorners = leagueInfo.leaguenameen?.toLowerCase()?.includes(' - corners') || false
    if (hasCorners) continue

    if (!leagueInfo.leagueid && !leagueInfo.leaguenameen) continue

    const findLeague = leagueInfo.leagueid
      ? (LeagueViva88.findOne({ idLeague: leagueInfo.leagueid }) as LeagueViva88Type)
      : (LeagueViva88.findOne({ nameLeague: leagueInfo.leaguenameen }) as LeagueViva88Type)

    if (findLeague) continue

    const nameLeague = leagueInfo.leaguenameen.trim()
    const standardLeague = dataLeagueViva88bet.find(
      (leagueViva88) => leagueViva88.nameLeague == nameLeague
    )

    LeagueViva88.create({
      idLeague: leagueInfo.leagueid,
      nameLeague,
      league: standardLeague?.league ?? ''
    })
  }
}

function processMatchRows(
  content: any[],
  reverseMap: Record<number, string>,
  gameType: GameType,
  Viva88Bet: Model
) {
  for (const row of content) {
    if (row[1] !== 'm') continue

    const matchInfo = extractRowInfo(row, reverseMap)

    const existingEvent = EventViva88.findOne({
      idEvent: matchInfo.matchid
    }) as EventViva88Type

    if (matchInfo.leagueid === undefined && existingEvent) {
      matchInfo.leagueid = existingEvent.idLeague
      matchInfo.hteamnameen = existingEvent.nameHome
      matchInfo.ateamnameen = existingEvent.nameAway
      matchInfo.isht = existingEvent.isht
    }

    if (typeof matchInfo.hteamnameen !== 'string' || typeof matchInfo.ateamnameen !== 'string') {
      continue
    }

    const league = LeagueViva88.findOne({ idLeague: matchInfo.leagueid }) as LeagueViva88Type
    if (!league) continue

    const leagueName = league.nameLeague.toUpperCase()
    if (leagueName.includes('SABA') || leagueName.includes('SOCCER')) continue

    const excludedLeagueSuffixes = [
      'OFFSIDE',
      'TOTAL CORNER & TOTAL GOAL',
      'WHICH TEAM WILL ADVANCE TO NEXT ROUND'
    ]
    if (excludedLeagueSuffixes.some((suffix) => leagueName.trim().endsWith(suffix))) continue

    if (!existingEvent) {
      createEvent(matchInfo, league, gameType)
    } else {
      updateEvent(matchInfo, existingEvent, gameType, Viva88Bet)
    }
  }
}

function createEvent(matchInfo: RowInfo, league: LeagueViva88Type, gameType: GameType) {
  const isBooking = BOOKING_LEAGUE_REGEX.test(league.nameLeague)
  if (
    isBooking &&
    (FIRST_BOOKING_TEAM_REGEX.test(matchInfo.hteamnameen) ||
      FIRST_BOOKING_TEAM_REGEX.test(matchInfo.ateamnameen))
  )
    return

  const baseLeagueName = isBooking
    ? league.nameLeague.replace(BOOKING_LEAGUE_REGEX, '').trim()
    : league.nameLeague
  const removeTeamSuffix = (name: string): string =>
    isBooking ? name.replace(BOOKING_TEAM_REGEX, '').trim() : name.trim()
  const baseHomeName = removeTeamSuffix(matchInfo.hteamnameen)
  const baseAwayName = removeTeamSuffix(matchInfo.ateamnameen)

  const standardHomeName = findStandardTeam({
    nameTeam: baseHomeName,
    nameLeague: baseLeagueName,
    platform: PLATFORM.VIVA88BET
  })

  const standardAwayName = findStandardTeam({
    nameTeam: baseAwayName,
    nameLeague: baseLeagueName,
    platform: PLATFORM.VIVA88BET
  })

  EventViva88.create({
    idEvent: matchInfo.matchid,
    nameHome: matchInfo.hteamnameen.trim(),
    nameAway: matchInfo.ateamnameen.trim(),
    home: standardHomeName?.team || baseHomeName,
    away: standardAwayName?.team || baseAwayName,
    idLeague: matchInfo.leagueid,
    liveawayscore: gameType == GAME_TYPES.RUNNING ? (matchInfo.liveawayscore ?? 0) : null,
    livehomescore: gameType == GAME_TYPES.RUNNING ? (matchInfo.livehomescore ?? 0) : null,
    livetimer: Number(matchInfo.livetimer) ?? null,
    awayred: matchInfo.awayred ?? null,
    homered: matchInfo.homered ?? null,
    nameLeague: league.nameLeague,
    league: standardHomeName?.league || baseLeagueName,
    liveperiod: matchInfo.liveperiod ?? 1,
    isht: matchInfo.isht ? 'HT' : ''
  })
}

function updateEvent(
  matchInfo: RowInfo,
  existingEvent: EventViva88Type,
  gameType: GameType,
  Viva88Bet: Model
) {
  const updateFields: RowInfo = {}

  updateFields.score = `${matchInfo.livehomescore ?? existingEvent.livehomescore ?? 0}-${matchInfo.liveawayscore ?? existingEvent.liveawayscore ?? 0}`

  matchInfo.liveperiod ??= existingEvent.liveperiod ?? 0
  updateFields.stat =
    matchInfo.isht === 'HT' || matchInfo.isht
      ? 'HT'
      : (getElapsedTime(
          matchInfo.livetimer ?? existingEvent.livetimer,
          matchInfo.liveperiod,
          gameType
        ) ?? '')

  if (matchInfo.awayred !== undefined) updateFields.awayred = matchInfo.awayred
  if (matchInfo.homered !== undefined) updateFields.homered = matchInfo.homered

  Viva88Bet.updateMany({ idEvent: matchInfo.matchid }, updateFields)
}

function processOddsRows(
  content: any[],
  reverseMap: Record<number, string>,
  gameType: GameType,
  Viva88Bet: Model
) {
  const records: RowInfo[] = []

  for (const row of content) {
    if (row[1] !== 'o') continue

    const matchInfo = extractRowInfo(row, reverseMap)

    let leagueid = matchInfo.leagueid ?? 0

    const relatedEvent = EventViva88.findOne({ idEvent: matchInfo.matchid }) as any
    if (relatedEvent) {
      leagueid = relatedEvent.idLeague
      matchInfo.hteamnameen = relatedEvent.nameHome ?? matchInfo.hteamnameen
      matchInfo.ateamnameen = relatedEvent.nameAway ?? matchInfo.ateamnameen
      matchInfo.leagueid = relatedEvent.idLeague ?? matchInfo.leagueid
      matchInfo.league = relatedEvent.league
      matchInfo.home = relatedEvent.home
      matchInfo.away = relatedEvent.away
      matchInfo.livetimer = matchInfo.livetimer ?? relatedEvent.livetimer
      matchInfo.liveperiod = matchInfo.liveperiod ?? relatedEvent.liveperiod
      matchInfo.awayred = matchInfo.awayred ?? relatedEvent.awayred
      matchInfo.homered = matchInfo.homered ?? relatedEvent.homered
      matchInfo.livehomescore = matchInfo.livehomescore ?? relatedEvent.livehomescore
      matchInfo.liveawayscore = matchInfo.liveawayscore ?? relatedEvent.liveawayscore
    }

    const existingTicket = Viva88Bet.findOne({ altLineId: matchInfo.oddsid }) as any

    if (leagueid === 0 && matchInfo.oddsid && existingTicket) {
      leagueid = existingTicket.idLeague ?? 0
      matchInfo.livetimer = matchInfo.livetimer ?? existingTicket.livetimer
      matchInfo.liveperiod = matchInfo.liveperiod ?? existingTicket.liveperiod
      matchInfo.awayred = matchInfo.awayred ?? existingTicket.awayred
      matchInfo.homered = matchInfo.homered ?? existingTicket.homered
    }

    const findLeague = leagueid
      ? (LeagueViva88.findOne({ idLeague: leagueid }) as LeagueViva88Type)
      : undefined

    if (!matchInfo.matchid && !matchInfo.oddsid) continue

    if (!existingTicket) {
      const dataSave = buildNewTicket(matchInfo, leagueid, findLeague, gameType)
      if (isTicketComplete(dataSave)) {
        records.push(dataSave)
        if (records.length >= BATCH_SIZE) {
          insertRecords(records, Viva88Bet)
        }
      }
    } else {
      updateTicket(matchInfo, existingTicket, Viva88Bet)
    }

    if (records.length > 0) {
      insertRecords(records, Viva88Bet)
    }
  }
}

function buildNewTicket(
  matchInfo: RowInfo,
  leagueid: number,
  findLeague: LeagueViva88Type | undefined,
  gameType: GameType
): RowInfo {
  let checkNumber =
    matchInfo.parenttypeid === 1 || matchInfo.parenttypeid === 3 || matchInfo.parenttypeid === 7
      ? 0
      : 1

  if (checkNumber === 0 && matchInfo.parenttypeid === 7 && matchInfo.bettype === 7) {
    checkNumber = 1
  }

  const dateObj = new Date(Number(matchInfo.livetimer) * 1000)
  dateObj.setMinutes(dateObj.getMinutes() + 1)

  const date = dateObj.toLocaleDateString('en-US', { day: '2-digit', month: '2-digit' })
  const time = dateObj.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })

  const isSpread = matchInfo.parenttypeid === 1 || matchInfo.parenttypeid === 7
  const hdpPoint = computeHdpPoint(matchInfo)

  return {
    market: BOOKING_LEAGUE_REGEX.test(findLeague?.nameLeague ?? '')
      ? MARKET_TYPES.BOOKING
      : MARKET_TYPES.MAIN,
    gameType,
    platform: PLATFORM.VIVA88BET,
    idLeague: leagueid ?? matchInfo.leagueid ?? '',
    nameLeague: findLeague?.nameLeague ?? matchInfo.league ?? '',
    idEvent: matchInfo.matchid,
    nameHome: matchInfo.hteamnameen,
    nameAway: matchInfo.ateamnameen,
    number: checkNumber,
    altLineId: matchInfo.oddsid,
    hdp_point: hdpPoint,
    home_over: matchInfo.odds1a,
    away_under: matchInfo.odds2a,
    redCard:
      gameType == GAME_TYPES.RUNNING ? `${matchInfo.homered ?? 0}-${matchInfo.awayred ?? 0}` : null,
    date,
    time,
    score:
      gameType == GAME_TYPES.RUNNING
        ? `${matchInfo.livehomescore ?? 0}-${matchInfo.liveawayscore ?? 0}`
        : null,
    stat: getElapsedTime(matchInfo.livetimer, matchInfo.liveperiod, gameType) ?? '',
    typeOdd: isSpread ? SPREAD : TOTAL,
    type: isSpread ? 'HDP' : 'OU',
    bettype: matchInfo.bettype ?? '',
    HDP: CONVERT_HDP[toPositiveNumber(Math.abs(hdpPoint))],
    specialOdd: null,
    league: matchInfo.league,
    home: matchInfo.home,
    away: matchInfo.away
  }
}

function isTicketComplete(dataSave: RowInfo): boolean {
  return REQUIRED_TICKET_FIELDS.every(
    (key) => dataSave[key] !== undefined && dataSave[key] !== null
  )
}

function updateTicket(matchInfo: RowInfo, existingTicket: DataCrawlType, Viva88Bet: Model) {
  const updateFields: RowInfo = {}

  if (
    matchInfo.hdp1 !== undefined &&
    matchInfo.hdp2 !== undefined &&
    matchInfo.parenttypeid !== undefined
  ) {
    updateFields.hdp_point = computeHdpPoint(matchInfo)
  }

  if (matchInfo.odds1a !== undefined) updateFields.home_over = matchInfo.odds1a
  if (matchInfo.odds2a !== undefined) updateFields.away_under = matchInfo.odds2a

  if (Object.keys(updateFields).length > 0) {
    Viva88Bet.update({ id: existingTicket.id }, updateFields)
  }
}

function processDeleteRows(content: any[], Viva88Bet: Model) {
  for (const row of content) {
    if (row[1] === '-o') {
      Viva88Bet.delete({ altLineId: row[3] })
    }
    if (row[1] === '-m') {
      EventViva88.delete({ idEvent: row[3] })
    }
  }
}

function getElapsedTime(kickoffTimestamp, liveperiod, gameType) {
  const now = Date.now()

  const kickoff = kickoffTimestamp * 1000

  const diffMs = Math.floor(now - kickoff)
  const diffMinutes = Math.floor(diffMs / 60000)

  if (diffMinutes < 0 || gameType === GAME_TYPES.EARLY) return ''
  const minutes = diffMinutes % 60
  if (liveperiod === 1) return `1H ${minutes}'`

  if (liveperiod === 2) return `2H ${minutes}'`
  return `1H ${minutes}'`
}

function insertRecords(records: any, Viva88Bet: Model) {
  Viva88Bet.insertMany(
    filterRecordsByMarket(records).map((record: any) => ({
      ...record,
      market: record.market ?? MARKET_TYPES.MAIN
    }))
  )
  records.length = 0
}

function createReverseMap(obj: Record<string, number>): Record<number, string> {
  const reverse: Record<number, string> = {}
  for (const key in obj) {
    reverse[obj[key]] = key
  }
  return reverse
}
