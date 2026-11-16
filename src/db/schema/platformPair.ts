export type PlatformPairType = {
  id: string
  platform1: string
  platform2: string
  key: string
}

const platformPairSchema = `
        id TEXT PRIMARY KEY NOT NULL,

        platform1 TEXT,
        platform2 TEXT,

        key TEXT
        `

export default platformPairSchema
