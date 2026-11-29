import { userFormSchema, usersFilterSchema } from './schemas';

const makeEmailOfLength = (length: number) => {
  const domain = '@example.com';
  return `${'a'.repeat(length - domain.length)}${domain}`;
};

describe('users schemas', () => {
  it('trims and lowercases email before validating in userFormSchema', () => {
    const parsed = userFormSchema.parse({
      name: '  Ada Lovelace  ',
      email: '  Ada@Example.COM  ',
      role: 'editor',
      status: 'active',
    });

    expect(parsed).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'editor',
      status: 'active',
    });
  });

  it('enforces a 254-character maximum on userFormSchema email after trimming', () => {
    const valid = userFormSchema.safeParse({
      name: 'Ada Lovelace',
      email: `  ${makeEmailOfLength(254)}  `,
      role: 'viewer',
      status: 'invited',
    });
    expect(valid.success).toBe(true);

    const tooLong = userFormSchema.safeParse({
      name: 'Ada Lovelace',
      email: makeEmailOfLength(255),
      role: 'viewer',
      status: 'invited',
    });
    expect(tooLong.success).toBe(false);
  });

  it('validates and trims UsersFilter.q with a 100-character maximum', () => {
    expect(usersFilterSchema.parse({ q: '  ava  ', status: 'active' })).toEqual({
      q: 'ava',
      status: 'active',
    });

    expect(usersFilterSchema.safeParse({ q: `  ${'a'.repeat(100)}  ` }).success).toBe(true);
    expect(usersFilterSchema.safeParse({ q: 'a'.repeat(101) }).success).toBe(false);
    expect(usersFilterSchema.parse({})).toEqual({});
  });
});
