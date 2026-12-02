export const fmt = (n: number | null | undefined) =>
  Number(n ?? 0).toLocaleString('fr-MA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' dh'

export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('fr-MA', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

export const fmtShort = (d: string) =>
  new Date(d).toLocaleDateString('fr-MA', { day: 'numeric', month: 'short' })
