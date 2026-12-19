import { formatPriceMinor, parsePriceMinor, parseQuantity } from '@/components/cabinet/price'

describe('formatPriceMinor', () => {
  it.each([
    [0, '0.00'],
    [12345, '123.45'],
    [5, '0.05'],
    [1999, '19.99'],
  ])('formats %i as %s', (minor, text) => {
    expect(formatPriceMinor(minor)).toBe(text)
  })
})

describe('parsePriceMinor', () => {
  it.each([
    ['19.99', 1999],
    ['19,99', 1999],
    ['0.29', 29],
    ['1.15', 115],
    ['0.1', 10],
    ['0.2', 20],
    ['12.5', 1250],
    ['12.', 1200],
    ['.5', 50],
    ['7', 700],
    ['0', 0],
    ['01.50', 150],
    [' 3.50 ', 350],
  ])('parses %s as %i', (text, minor) => {
    expect(parsePriceMinor(text)).toBe(minor)
  })

  it.each([
    '',
    '  ',
    '.',
    ',',
    '-1',
    '-0.5',
    '1.234',
    'abc',
    '1.2.3',
    '1e3',
    'NaN',
    'Infinity',
    '90071992547409.92',
    '99999999999999999999',
  ])('rejects %j', (text) => {
    expect(parsePriceMinor(text)).toBeNull()
  })

  it('round-trips format -> parse', () => {
    for (const minor of [0, 1, 29, 115, 1999, 12345, 99999]) {
      expect(parsePriceMinor(formatPriceMinor(minor))).toBe(minor)
    }
  })

  it('does not drift on 0.1 + 0.2', () => {
    const sum = (parsePriceMinor('0.1') ?? NaN) + (parsePriceMinor('0.2') ?? NaN)
    expect(formatPriceMinor(sum)).toBe('0.30')
  })
})

describe('parseQuantity', () => {
  it.each([
    ['0', 0],
    ['15', 15],
    [' 7 ', 7],
  ])('parses %s', (t, n) => expect(parseQuantity(t)).toBe(n))

  it.each(['', '-1', '1.5', '1e3', 'abc', '99999999999999999999'])('rejects %j', (t) =>
    expect(parseQuantity(t)).toBeNull(),
  )
})
