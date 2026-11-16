const accountSwitchSchema = `
        id TEXT PRIMARY KEY NOT NULL,

        loginID TEXT,
        password TEXT,
        secret TEXT,

        loginURL TEXT,
        customIP TEXT,
        proxyIP TEXT,
        proxyPort TEXT,
        proxyUsername TEXT,
        proxyPassword TEXT,
        proxyScope TEXT,

        platformName TEXT
      `

export default accountSwitchSchema
