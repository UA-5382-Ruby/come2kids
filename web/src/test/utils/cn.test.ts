import { cn } from '@/utils/cn'

describe('cn', () => {
  it('joins truthy class names', () => {
    expect(cn('a', 'b')).toBe('a b')
  })

  it('drops empty values', () => {
    expect(cn('a', false, null, undefined, 'b')).toBe('a b')
  })
})
