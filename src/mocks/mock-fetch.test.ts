import { createMockFetch } from './mock-fetch';

const fetch = createMockFetch({ latencyMs: 0 });
const BASE = 'https://mock.api.local/api/v1';

async function call(path: string, init: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, init);
  return { status: res.status, body: res.status === 204 ? null : ((await res.json()) as any) };
}

async function login() {
  const { body } = await call('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'demo@example.com', password: 'password123' }),
  });
  return { Authorization: `Bearer ${body.data.accessToken as string}` };
}

/** The mock must honour the same contract as the Node.js-Template API. */
describe('mock API contract', () => {
  it('signs in and rejects bad credentials with the API error codes', async () => {
    const bad = await call('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'demo@example.com', password: 'nope' }),
    });
    expect(bad).toMatchObject({
      status: 401,
      body: { success: false, error: { code: 'INVALID_CREDENTIALS' } },
    });
    expect(await login()).toHaveProperty('Authorization');
  });

  it('requires a token and paginates users', async () => {
    expect((await call('/users')).status).toBe(401);

    const { body } = await call('/users?page=2&pageSize=20&status=active', {
      headers: await login(),
    });
    expect(body.meta).toMatchObject({ page: 2, pageSize: 20 });
    expect(body.data.every((u: { status: string }) => u.status === 'active')).toBe(true);
  });

  it('reports email conflicts on the field', async () => {
    const { status, body } = await call('/users', {
      method: 'POST',
      headers: await login(),
      body: JSON.stringify({ name: 'Copy', email: 'demo@example.com' }),
    });
    expect(status).toBe(409);
    expect(body.error).toMatchObject({ code: 'EMAIL_TAKEN', details: { field: 'email' } });
  });

  it('answers unknown routes with a 404 envelope', async () => {
    expect(await call('/nope')).toMatchObject({
      status: 404,
      body: { error: { code: 'ROUTE_NOT_FOUND' } },
    });
  });

  it('normalises paths against a custom baseUrl and strips hash fragments', async () => {
    const customFetch = createMockFetch({
      latencyMs: 0,
      baseUrl: 'https://staging.example.com/backend',
    });
    const res = await customFetch('https://staging.example.com/backend/auth/login#fragment', {
      method: 'POST',
      body: JSON.stringify({ email: 'demo@example.com', password: 'password123' }),
    });
    expect(res.status).toBe(200);
  });

  it('returns 400 INVALID_JSON for malformed or non-object JSON bodies', async () => {
    expect(
      await call('/auth/login', {
        method: 'POST',
        body: '{bad json',
      }),
    ).toMatchObject({
      status: 400,
      body: { success: false, error: { code: 'INVALID_JSON' } },
    });

    expect(
      await call('/auth/login', {
        method: 'POST',
        body: JSON.stringify(['not', 'an', 'object']),
      }),
    ).toMatchObject({
      status: 400,
      body: { success: false, error: { code: 'INVALID_JSON' } },
    });
  });

  it('whitelists and normalises fields on PATCH /me and PATCH /users/:id', async () => {
    const headers = await login();
    const meRes = await call('/me', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        name: '  Admin Updated  ',
        email: 'ADMIN@EXAMPLE.COM',
        role: 'viewer',
        id: 'hacked',
      }),
    });
    expect(meRes.status).toBe(200);
    expect(meRes.body.data).toMatchObject({
      id: 'usr_0001',
      name: 'Admin Updated',
      email: 'admin@example.com',
      role: 'admin',
    });

    const userRes = await call('/users/usr_0002', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        name: '  Ava Updated  ',
        email: 'AVA.NEW@EXAMPLE.COM',
        role: 'admin',
        id: 'hacked',
      }),
    });
    expect(userRes.status).toBe(200);
    expect(userRes.body.data).toMatchObject({
      id: 'usr_0002',
      name: 'Ava Updated',
      email: 'ava.new@example.com',
      role: 'admin',
    });
  });

  it('validates POST /users required fields and generates collision-free IDs', async () => {
    const headers = await login();
    const invalid = await call('/users', {
      method: 'POST',
      headers,
      body: JSON.stringify({ role: 'viewer' }),
    });
    expect(invalid).toMatchObject({
      status: 400,
      body: { error: { code: 'VALIDATION_ERROR' } },
    });

    const first = await call('/users', {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: 'User One', email: 'one@example.com' }),
    });
    const second = await call('/users', {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: 'User Two', email: 'two@example.com' }),
    });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.data.id).not.toBe(second.body.data.id);
  });

  it('rotates refresh tokens and rejects reused or logged-out tokens with TOKEN_REUSED', async () => {
    const loginRes = await call('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'demo@example.com', password: 'password123' }),
    });
    const firstRefresh = loginRes.body.data.refreshToken as string;

    const refreshed = await call('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: firstRefresh }),
    });
    expect(refreshed.status).toBe(200);
    const secondRefresh = refreshed.body.data.refreshToken as string;
    expect(secondRefresh).not.toBe(firstRefresh);

    const reused = await call('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: firstRefresh }),
    });
    expect(reused).toMatchObject({
      status: 401,
      body: { error: { code: 'TOKEN_REUSED' } },
    });

    // Reuse detection should also revoke the active child token.
    const childAfterReuse = await call('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: secondRefresh }),
    });
    expect(childAfterReuse.status).toBe(401);
  });

  it('clamps pagination bounds cleanly without NaN or Infinity', async () => {
    const headers = await login();
    const { status, body } = await call('/users?page=abc&pageSize=0', { headers });
    expect(status).toBe(200);
    expect(body.meta).toMatchObject({ page: 1, pageSize: 1 });
    expect(Number.isFinite(body.meta.totalPages)).toBe(true);

    const large = await call('/users?page=-3&pageSize=500', { headers });
    expect(large.status).toBe(200);
    expect(large.body.meta).toMatchObject({ page: 1, pageSize: 100 });
  });
});
