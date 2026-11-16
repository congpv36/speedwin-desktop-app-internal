const settingPerMatchLimitSettingSchema = `
        id TEXT PRIMARY KEY NOT NULL,

        namePlatform TEXT,
        limitMethod TEXT,

        limitType TEXT,
        totalAmount TEXT,
        totalCount TEXT
      `

export default settingPerMatchLimitSettingSchema
