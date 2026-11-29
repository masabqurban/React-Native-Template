import { profileSchema, signInSchema } from './schemas';

const makeEmailOfLength = (length: number) => {
  const domain = '@example.com';
  return `${'a'.repeat(length - domain.length)}${domain}`;
};

describe('auth schemas', () => {
  it('trims and lowercases email before validating in signInSchema and profileSchema', () => {
    expect(signInSchema.parse({ email: '  Demo@Example.COM  ', password: 'password123' })).toEqual({
      email: 'demo@example.com',
      password: 'password123',
    });

    expect(profileSchema.parse({ name: '  Demo Admin  ', email: '  Demo@Example.COM  ' })).toEqual({
      name: 'Demo Admin',
      email: 'demo@example.com',
    });
  });

  it('enforces a 254-character maximum on email after trimming', () => {
    const exactMaxEmail = makeEmailOfLength(254);
    expect(
      signInSchema.safeParse({ email: `  ${exactMaxEmail}  `, password: 'secret' }).success,
    ).toBe(true);
    expect(profileSchema.safeParse({ name: 'Demo', email: `  ${exactMaxEmail}  ` }).success).toBe(
      true,
    );

    const tooLongEmail = makeEmailOfLength(255);
    expect(signInSchema.safeParse({ email: tooLongEmail, password: 'secret' }).success).toBe(false);
    expect(profileSchema.safeParse({ name: 'Demo', email: tooLongEmail }).success).toBe(false);
  });

  it('rejects whitespace-only and invalid emails', () => {
    expect(signInSchema.safeParse({ email: '   ', password: 'secret' }).success).toBe(false);
    expect(profileSchema.safeParse({ name: 'Demo', email: 'not-an-email' }).success).toBe(false);
  });
});
