import { describe, expect, it } from 'vitest';
import { validateEnv } from './env';

describe('validateEnv', () => {
  it('applies defaults for minimal valid configuration', () => {
    const env = validateEnv({
      DATABASE_URL: 'postgresql://nu:nu_ci_only@localhost:5433/nu_engobgn_test',
      JWT_ACCESS_SECRET: 'super-secret-value-1234',
    });

    expect(env).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DATABASE_URL: 'postgresql://nu:nu_ci_only@localhost:5433/nu_engobgn_test',
      JWT_ACCESS_SECRET: 'super-secret-value-1234',
      JWT_ACCESS_TTL_MINUTES: 15,
      REFRESH_TOKEN_TTL_DAYS: 30,
      CORS_ORIGINS: '',
    });
  });

  it('throws a readable error when required variables are invalid', () => {
    expect(() =>
      validateEnv({
        DATABASE_URL: 'not-a-url',
        JWT_ACCESS_SECRET: 'short',
      }),
    ).toThrow(/Invalid environment configuration:/);
  });
});
