const PRICE_PATTERN = /^(\d*)(?:[.,](\d{0,2}))?$/

/** Formats minor units (e.g. cents) as a canonical decimal string: `12345` → `"123.45"`. */
export function formatPriceMinor(priceMinor: number): string {
  return (priceMinor / 100).toFixed(2)
}

/**
 * Parses user input into minor units without float arithmetic (so `"1.15"` → `115`).
 * Accepts `.` or `,` as the separator, at most 2 decimals, non-negative.
 * Intermediate drafts such as `"12."` and `".5"` are valid. Returns `null` otherwise,
 * including results above `Number.MAX_SAFE_INTEGER`.
 */
export function parsePriceMinor(text: string): number | null {
  const match = PRICE_PATTERN.exec(text.trim())
  if (!match) return null

  const [, whole = '', fraction = ''] = match
  if (whole === '' && fraction === '') return null

  const minor = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0'))
  return Number.isSafeInteger(minor) ? minor : null
}

/** Parses a non-negative integer from text (string-based, no float math); `null` if invalid. */
export function parseQuantity(text: string): number | null {
  const trimmed = text.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const value = Number(trimmed)
  return Number.isSafeInteger(value) ? value : null
}
