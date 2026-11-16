export interface CellPosition {
  rowIndex: number
  columnId: string
}

export const cellKey = (rowIndex: number, columnId: string) => `${rowIndex}-${columnId}`

export const parseCellKey = (key: string): CellPosition => {
  const [rowIndex, columnId] = key.split('-')
  return { rowIndex: Number(rowIndex), columnId }
}

export const VALID_PROXY_SCOPES = ['OnlyLogin', 'Full', 'None']

const IP_REGEX = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/

export const sanitizeProxyScope = (value: unknown): string =>
  VALID_PROXY_SCOPES.includes(value as string) ? (value as string) : 'None'

export const sanitizeCustomIP = (value: unknown): string =>
  IP_REGEX.test(value as string) ? (value as string) : ''
