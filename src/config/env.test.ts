import { parseEnv } from './env';

describe('parseEnv', () => {
  it('allows empty env outside production for local mock development', () => {
    expect(parseEnv({ EXPO_PUBLIC_API_URL: '', EXPO_PUBLIC_ENABLE_MOCKS: '' })).toEqual({
      EXPO_PUBLIC_API_URL: undefined,
      EXPO_PUBLIC_ENABLE_MOCKS: undefined,
    });
    expect(parseEnv({}, 'preview')).toEqual({
      EXPO_PUBLIC_API_URL: undefined,
      EXPO_PUBLIC_ENABLE_MOCKS: undefined,
    });
  });

  it('throws when mocks are explicitly disabled without an API URL', () => {
    expect(() => parseEnv({ EXPO_PUBLIC_ENABLE_MOCKS: 'false' })).toThrow(
      'EXPO_PUBLIC_API_URL is required',
    );
  });

  it('throws when APP_VARIANT=production omits EXPO_PUBLIC_API_URL without explicit mocks', () => {
    expect(() => parseEnv({ EXPO_PUBLIC_API_URL: '' }, 'production')).toThrow(
      'Production builds (APP_VARIANT=production) require EXPO_PUBLIC_API_URL',
    );
  });

  it('allows APP_VARIANT=production when EXPO_PUBLIC_API_URL is configured', () => {
    expect(
      parseEnv({ EXPO_PUBLIC_API_URL: 'https://api.example.com/api/v1/' }, 'production'),
    ).toEqual({
      EXPO_PUBLIC_API_URL: 'https://api.example.com/api/v1',
      EXPO_PUBLIC_ENABLE_MOCKS: undefined,
    });
  });

  it('allows APP_VARIANT=production demo builds when EXPO_PUBLIC_ENABLE_MOCKS=true', () => {
    expect(
      parseEnv({ EXPO_PUBLIC_API_URL: '', EXPO_PUBLIC_ENABLE_MOCKS: 'true' }, 'production'),
    ).toEqual({
      EXPO_PUBLIC_API_URL: undefined,
      EXPO_PUBLIC_ENABLE_MOCKS: true,
    });
  });
});
