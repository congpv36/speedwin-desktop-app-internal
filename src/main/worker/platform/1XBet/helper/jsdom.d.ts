// Minimal ambient typing for the `jsdom` package.
//
// Deliberately not using @types/jsdom: it pulls in `/// <reference lib="dom" />`,
// which merges DOM globals (e.g. AbortSignal) into this project's Node compilation
// and conflicts with node-fetch's own AbortSignal typing elsewhere in the codebase.
declare module 'jsdom' {
  export class JSDOM {
    constructor(html?: string, options?: Record<string, unknown>)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    readonly window: any
  }

  export class VirtualConsole {
    sendTo(console: Console, options?: { omitJSDOMErrors?: boolean }): this
  }
}
