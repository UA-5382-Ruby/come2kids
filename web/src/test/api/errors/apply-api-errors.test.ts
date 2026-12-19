import { applyApiErrors, type SetFieldError } from '@/api/errors/apply-api-errors'

function createMockSetError(): SetFieldError & {
  calls: Array<{ field: string; error: { type: string; message: string } }>
} {
  const calls: Array<{ field: string; error: { type: string; message: string } }> = []
  const fn = ((field: string, error: { type: string; message: string }) => {
    calls.push({ field, error })
  }) as SetFieldError & { calls: typeof calls }
  fn.calls = calls
  return fn
}

describe('applyApiErrors', () => {
  it('maps details[].field to setError calls', () => {
    const setError = createMockSetError()
    const error = {
      code: 'VALIDATION_ERROR',
      message: 'Validation failed.',
      details: [
        { field: 'first_name', message: "can't be blank" },
        { field: 'email', message: 'has already been taken' },
      ],
    }

    const result = applyApiErrors(error, setError)

    expect(result.applied).toEqual(['first_name', 'email'])
    expect(result.generalMessage).toBeUndefined()
    expect(setError.calls).toEqual([
      { field: 'first_name', error: { type: 'server', message: "can't be blank" } },
      { field: 'email', error: { type: 'server', message: 'has already been taken' } },
    ])
  })

  it('handles the PUT /users/me exception (errors instead of details)', () => {
    const setError = createMockSetError()
    const error = {
      code: 'VALIDATION_ERROR',
      message: 'Validation failed.',
      errors: [{ field: 'phone', message: 'is invalid' }],
    } as Parameters<typeof applyApiErrors>[0]

    const result = applyApiErrors(error, setError)

    expect(result.applied).toEqual(['phone'])
    expect(setError.calls).toEqual([
      { field: 'phone', error: { type: 'server', message: 'is invalid' } },
    ])
  })

  it('returns generalMessage when details are empty', () => {
    const setError = createMockSetError()
    const error = {
      code: 'VALIDATION_ERROR',
      message: 'Something went wrong.',
      details: [],
    }

    const result = applyApiErrors(error, setError)

    expect(result.applied).toEqual([])
    expect(result.generalMessage).toBe('Something went wrong.')
    expect(setError.calls).toEqual([])
  })

  it('returns generalMessage when details are missing', () => {
    const setError = createMockSetError()
    const error = {
      code: 'VALIDATION_ERROR',
      message: 'Something went wrong.',
    }

    const result = applyApiErrors(error, setError)

    expect(result.applied).toEqual([])
    expect(result.generalMessage).toBe('Something went wrong.')
  })

  it('treats detail without field as generalMessage', () => {
    const setError = createMockSetError()
    const error = {
      code: 'VALIDATION_ERROR',
      message: 'Validation failed.',
      details: [{ message: 'Global rule violated' }],
    }

    const result = applyApiErrors(error, setError)

    expect(result.applied).toEqual([])
    expect(result.generalMessage).toBe('Global rule violated')
  })

  it('mixes field errors and general message correctly', () => {
    const setError = createMockSetError()
    const error = {
      code: 'VALIDATION_ERROR',
      message: 'Validation failed.',
      details: [{ field: 'email', message: 'is invalid' }, { message: 'Password policy changed' }],
    }

    const result = applyApiErrors(error, setError)

    expect(result.applied).toEqual(['email'])
    expect(result.generalMessage).toBe('Password policy changed')
    expect(setError.calls).toEqual([
      { field: 'email', error: { type: 'server', message: 'is invalid' } },
    ])
  })

  it('ignores details with blank field strings', () => {
    const setError = createMockSetError()
    const error = {
      code: 'VALIDATION_ERROR',
      message: 'Validation failed.',
      details: [
        { field: '   ', message: 'should be ignored' },
        { field: 'name', message: 'is required' },
      ],
    }

    const result = applyApiErrors(error, setError)

    expect(result.applied).toEqual(['name'])
    expect(result.generalMessage).toBe('should be ignored')
  })
})
