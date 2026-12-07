/* eslint-disable @typescript-eslint/no-explicit-any */
import db from '@db/config/database'
import Model, {
  Account,
  AccountPair,
  bumpCacheVersion,
  clearTable,
  dropNameTeamLookupIndex,
  ensureNameTeamLookupIndex,
  NAME_TEAM_CACHE_KEY,
  NameLeague,
  Platform,
  PlatformPair,
  PlatformUrl,
  SettingPerMatchLimit,
  SportsBook
} from '@db/model'
import { AccountPairDBType } from '@db/schema/accountPair'
import { PlatformPairType } from '@db/schema/platformPair'
import { v4 as uuidv4 } from 'uuid'

import { isAllowedPlatform } from '@shared/common/constants'
import { AccountType, SettingPerMatchLimitType, SportsBookType } from '@shared/common/types'

import { ensureTrailingSlash } from '@/browserWindows/service/ensureTrailingSlash'
import { systemLogToFile } from '@/worker/lib/systemLogToFile'

export const fetchDataSystem = async (
  url: string,
  model: Model,
  mapFn: any,
  accessToken: string
) => {
  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` }
  })

  if (!response.ok) {
    await systemLogToFile(`Get ${url}: ${JSON.stringify(response.statusText)}`, 'Error')
    console.error(`Error fetching ${url}:`, response.statusText)
    return
  }

  const responseData = (await response.json()) as { data: { rows: any[] } }
  await systemLogToFile(`Get ${new URL(url).pathname}: Response 200 OK`, 'Program')

  const { rows } = responseData.data

  const mappedRows: any[] =
    model === Platform ? [] : rows.map(mapFn).filter((item) => item !== null)

  const transaction = db.transaction(async () => {
    if (model === Platform) {
      clearTable('PlatformUrl')
      clearTable('Platform')

      rows.push({
        id: '197f36e1-71d1-4a7b-9c2c-1fd90269287f',
        platformName: 'Pinnacle',
        url: 'https://www.pinnacle.com/',
        urls: ['https://www.pinnacle.com/'],
        createdAt: '2025-08-29T07:54:01.680Z',
        updatedAt: '2026-02-09T03:56:05.130Z',
        deletedAt: null
      })

      const allowedPlatforms = rows.filter(
        (platform: { id: string; platformName: string; url: string; urls: string[] }) =>
          isAllowedPlatform(platform.platformName)
      )

      const platformNamesFromApi = new Set(
        allowedPlatforms.map((platform) => platform.platformName as string)
      )

      for (const platform of allowedPlatforms) {
        if (platform.urls.length !== 0) {
          for (const urlOption of platform.urls) {
            PlatformUrl.create({
              id: uuidv4(),
              url: ensureTrailingSlash(urlOption),
              platformName: platform.platformName
            })
          }
        }

        const existingRecord = Platform.findOne({ uuid: platform.id })

        if (!existingRecord) {
          Platform.create({
            uuid: platform.id,
            name: platform.platformName,
            url: platform.url
          })
        }
      }

      const listAccount = Account.findAll() as AccountType[]
      for (const acc of listAccount) {
        if (!platformNamesFromApi.has(acc.platformName)) {
          Account.delete({ id: acc.id })
        }
      }

      const listSportsBook = SportsBook.findAll() as SportsBookType[]
      for (const sportsBook of listSportsBook) {
        if (!platformNamesFromApi.has(sportsBook.platform)) {
          SportsBook.delete({ id: sportsBook.id })
        }
      }

      const listSettingPerMatchLimit = SettingPerMatchLimit.findAll() as SettingPerMatchLimitType[]
      for (const settingPerMatchLimit of listSettingPerMatchLimit) {
        if (!platformNamesFromApi.has(settingPerMatchLimit.namePlatform)) {
          SettingPerMatchLimit.delete({ id: settingPerMatchLimit.id })
        }
      }

      const listPlatformPair = PlatformPair.findAll() as PlatformPairType[]
      for (const item of listPlatformPair) {
        const [platformA, platformB] = item.key.split('_')

        if (!platformNamesFromApi.has(platformA) || !platformNamesFromApi.has(platformB)) {
          PlatformPair.delete({ id: item.id })
        }
      }

      const listAccountPair = AccountPair.findAll() as AccountPairDBType[]
      for (const item of listAccountPair) {
        const [platformA, platformB] = item.key.split('_')

        if (!platformNamesFromApi.has(platformA) || !platformNamesFromApi.has(platformB)) {
          AccountPair.delete({ id: item.id })
        }
      }
    } else {
      if (model === NameLeague) {
        clearTable('NameLeague')
      } else {
        dropNameTeamLookupIndex()
        clearTable('NameTeam')
      }

      let insertStmt
      if (model === NameLeague) {
        insertStmt = db.prepare(`
            INSERT INTO NameLeague (nameLeague, platform, idPlatform, league)
            VALUES (?, ?, ?, ?)
          `)
      } else {
        insertStmt = db.prepare(`
            INSERT INTO NameTeam (nameTeam, nameLeague, platform, idPlatform, team, league)
            VALUES (?, ?, ?, ?, ?, ?)
          `)
      }

      for (const mappedData of mappedRows) {
        if (model === NameLeague) {
          insertStmt.run(
            mappedData.data.nameLeague,
            mappedData.data.platform,
            mappedData.data.idPlatform,
            mappedData.data.league
          )
        } else {
          insertStmt.run(
            mappedData.data.nameTeam,
            mappedData.data.nameLeague,
            mappedData.data.platform,
            mappedData.data.idPlatform,
            mappedData.data.team,
            mappedData.data.league
          )
        }
      }

      if (model !== NameLeague) {
        ensureNameTeamLookupIndex()
        bumpCacheVersion(NAME_TEAM_CACHE_KEY)
      }
    }
  })
  transaction.immediate()
}
