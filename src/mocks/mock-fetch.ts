import { apiBaseUrl } from '@/config/env';

import { db, DEMO_CREDENTIALS, type MockRole, type MockStatus, type MockUser } from './db';

/*
 * A `fetch` replacement that answers like the companion Node.js-Template API:
 *   POST /auth/login · /auth/refresh · /auth/logout
 *   GET/PATCH /me · GET /dashboard/summary
 *   GET/POST /users · GET/PATCH/DELETE /users/:id
 * Same envelopes, status codes and error codes, so switching to the real API
 * is only a matter of setting EXPO_PUBLIC_API_URL.
 */

type Handler = (ctx: {
  body: Record<string, unknown>;
  query: Record<string, string>;
  params: Record<string, string>;
  actor: MockUser | undefined;
}) => Response | Promise<Response>;

const VALID_ROLES = new Set<MockRole>(['admin', 'editor', 'viewer']);
const VALID_STATUSES = new Set<MockStatus>(['active', 'invited', 'suspended']);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const ok = (data: unknown, status = 200, meta?: unknown) =>
  json({ success: true, data, ...(meta ? { meta } : {}) }, status);
const fail = (status: number, code: string, message: string, details?: unknown) =>
  json({ success: false, error: { code, message, details } }, status);
const noContent = () => new Response(null, { status: 204 });
const unauthorized = () => fail(401, 'TOKEN_INVALID', 'Your session has expired.');

// MOCK TOKENS ONLY: a real API issues signed JWTs and stores hashed refresh tokens.
const ACCESS_TTL_MS = 15 * 60_000;
let nextTokenSeq = 1;
let nextUserSeq = 1;

function issueTokens(userId: string) {
  const refreshToken = `mock-refresh.${userId}.${nextTokenSeq++}.${Math.random().toString(36).slice(2)}`;
  db.refreshTokens.active.set(refreshToken, userId);
  return {
    accessToken: `mock-access.${userId}.${Date.now() + ACCESS_TTL_MS}`,
    refreshToken,
    accessTokenExpiresAt: new Date(Date.now() + ACCESS_TTL_MS).toISOString(),
  };
}

function revokeUserTokens(userId: string) {
  for (const [token, owner] of db.refreshTokens.active.entries()) {
    if (owner === userId) {
      db.refreshTokens.active.delete(token);
      db.refreshTokens.revoked.add(token);
    }
  }
}

function actorFrom(headers: Headers): MockUser | undefined {
  const [kind, userId, expiresAt] =
    headers
      .get('Authorization')
      ?.replace(/^Bearer /, '')
      .split('.') ?? [];
  if (kind !== 'mock-access' || Number(expiresAt) < Date.now()) return undefined;
  return db.users.find((u) => u.id === userId && u.status === 'active');
}

const emailTaken = (email: string, exceptId?: string) =>
  db.users.some((u) => u.email === email.toLowerCase() && u.id !== exceptId);
const conflict = () =>
  fail(409, 'EMAIL_TAKEN', 'Another account already uses this email.', { field: 'email' });

const authed =
  (handler: Handler): Handler =>
  (ctx) =>
    ctx.actor ? handler(ctx) : unauthorized();

const routes: [method: string, pattern: string, handler: Handler][] = [
  [
    'POST',
    '/auth/login',
    ({ body }) => {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const user = db.users.find((u) => u.email === email);
      if (!user || body.password !== DEMO_CREDENTIALS.password) {
        return fail(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
      }
      if (user.status !== 'active') {
        return fail(403, 'ACCOUNT_INACTIVE', 'This account is not active.');
      }
      user.lastActiveAt = new Date().toISOString();
      return ok({ ...issueTokens(user.id), user });
    },
  ],
  [
    'POST',
    '/auth/refresh',
    ({ body }) => {
      const token = typeof body.refreshToken === 'string' ? body.refreshToken : '';
      if (db.refreshTokens.revoked.has(token)) {
        const [, tokenUserId] = token.split('.');
        if (tokenUserId) revokeUserTokens(tokenUserId);
        return fail(401, 'TOKEN_REUSED', 'Refresh token has already been used.');
      }
      const userId = db.refreshTokens.active.get(token);
      if (!userId) return unauthorized();
      db.refreshTokens.active.delete(token);
      db.refreshTokens.revoked.add(token);

      const user = db.users.find((u) => u.id === userId && u.status === 'active');
      if (!user) return unauthorized();
      const { accessToken, refreshToken, accessTokenExpiresAt } = issueTokens(user.id);
      return ok({ accessToken, refreshToken, accessTokenExpiresAt });
    },
  ],
  [
    'POST',
    '/auth/logout',
    ({ body }) => {
      if (typeof body.refreshToken === 'string' && body.refreshToken) {
        db.refreshTokens.active.delete(body.refreshToken);
        db.refreshTokens.revoked.add(body.refreshToken);
      }
      return noContent();
    },
  ],
  ['GET', '/me', authed(({ actor }) => ok(actor))],
  [
    'PATCH',
    '/me',
    authed(({ actor, body }) => {
      const target = actor as MockUser;
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : undefined;
      if (email !== undefined && emailTaken(email, target.id)) return conflict();
      if (typeof body.name === 'string') target.name = body.name.trim();
      if (email !== undefined) target.email = email;
      return ok(target);
    }),
  ],
  [
    'GET',
    '/dashboard/summary',
    authed(() => {
      const count = (status: MockUser['status']) =>
        db.users.filter((u) => u.status === status).length;
      return ok({
        stats: [
          {
            key: 'users',
            label: 'Total users',
            value: db.users.length,
            change: 0.124,
            unit: 'count',
          },
          { key: 'new', label: 'New this month', value: 8, change: 0.06, unit: 'count' },
          {
            key: 'active',
            label: 'Active users',
            value: count('active'),
            change: 0.052,
            unit: 'count',
          },
          {
            key: 'pending',
            label: 'Pending invites',
            value: count('invited'),
            change: -0.1,
            unit: 'count',
          },
        ],
        suspended: count('suspended'),
        signups: [
          { month: 'Jun', count: 42 },
          { month: 'Jul', count: 58 },
          { month: 'Aug', count: 51 },
          { month: 'Sep', count: 73 },
          { month: 'Oct', count: 88 },
          { month: 'Nov', count: 96 },
        ],
      });
    }),
  ],
  [
    'GET',
    '/users',
    authed(({ query }) => {
      const q = query.q?.trim().toLowerCase();
      const { role, status } = query;
      const rawPage = Number(query.page ?? 1);
      const rawPageSize = Number(query.pageSize ?? 10);
      const page = Number.isFinite(rawPage) ? Math.max(1, Math.trunc(rawPage)) : 1;
      const pageSize = Number.isFinite(rawPageSize)
        ? Math.min(100, Math.max(1, Math.trunc(rawPageSize)))
        : 10;
      const filtered = db.users
        .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.includes(q))
        .filter((u) => !role || u.role === role)
        .filter((u) => !status || u.status === status)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return ok(filtered.slice((page - 1) * pageSize, page * pageSize), 200, {
        page,
        pageSize,
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / pageSize),
      });
    }),
  ],
  [
    'GET',
    '/users/:id',
    authed(({ params }) => {
      const user = db.users.find((u) => u.id === params.id);
      return user ? ok(user) : fail(404, 'NOT_FOUND', 'User not found.');
    }),
  ],
  [
    'POST',
    '/users',
    authed(({ body, actor }) => {
      if (actor?.role !== 'admin') return fail(403, 'FORBIDDEN', 'You do not have permission.');
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!name) {
        return fail(400, 'VALIDATION_ERROR', 'Name is required.', { field: 'name' });
      }
      if (!email || !email.includes('@')) {
        return fail(400, 'VALIDATION_ERROR', 'A valid email is required.', { field: 'email' });
      }
      if (
        body.role !== undefined &&
        (typeof body.role !== 'string' || !VALID_ROLES.has(body.role as MockRole))
      ) {
        return fail(400, 'VALIDATION_ERROR', 'Invalid role.', { field: 'role' });
      }
      if (
        body.status !== undefined &&
        (typeof body.status !== 'string' || !VALID_STATUSES.has(body.status as MockStatus))
      ) {
        return fail(400, 'VALIDATION_ERROR', 'Invalid status.', { field: 'status' });
      }
      if (emailTaken(email)) return conflict();
      const user: MockUser = {
        id: `usr_${Date.now()}_${nextUserSeq++}`,
        name,
        email,
        role: (body.role as MockRole | undefined) ?? 'viewer',
        status: (body.status as MockStatus | undefined) ?? 'invited',
        createdAt: new Date().toISOString(),
        lastActiveAt: null,
      };
      db.users.unshift(user);
      return ok(user, 201);
    }),
  ],
  [
    'PATCH',
    '/users/:id',
    authed(({ params, body, actor }) => {
      if (actor?.role !== 'admin') return fail(403, 'FORBIDDEN', 'You do not have permission.');
      const user = db.users.find((u) => u.id === params.id);
      if (!user) return fail(404, 'NOT_FOUND', 'User not found.');
      if (
        body.role !== undefined &&
        (typeof body.role !== 'string' || !VALID_ROLES.has(body.role as MockRole))
      ) {
        return fail(400, 'VALIDATION_ERROR', 'Invalid role.', { field: 'role' });
      }
      if (
        body.status !== undefined &&
        (typeof body.status !== 'string' || !VALID_STATUSES.has(body.status as MockStatus))
      ) {
        return fail(400, 'VALIDATION_ERROR', 'Invalid status.', { field: 'status' });
      }
      if (
        actor.id === user.id &&
        ((body.role !== undefined && body.role !== user.role) ||
          (body.status !== undefined && body.status !== 'active'))
      ) {
        return fail(422, 'CANNOT_MODIFY_SELF', "You can't change your own role or status.");
      }
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : undefined;
      if (email !== undefined && emailTaken(email, user.id)) return conflict();
      if (typeof body.name === 'string') user.name = body.name.trim();
      if (email !== undefined) user.email = email;
      if (typeof body.role === 'string') user.role = body.role as MockRole;
      if (typeof body.status === 'string') user.status = body.status as MockStatus;
      return ok(user);
    }),
  ],
  [
    'DELETE',
    '/users/:id',
    authed(({ params, actor }) => {
      if (actor?.role !== 'admin') return fail(403, 'FORBIDDEN', 'You do not have permission.');
      if (actor.id === params.id) {
        return fail(422, 'CANNOT_DELETE_SELF', "You can't delete your own account.");
      }
      const before = db.users.length;
      db.users = db.users.filter((u) => u.id !== params.id);
      return db.users.length < before ? noContent() : fail(404, 'NOT_FOUND', 'User not found.');
    }),
  ],
];

/** Plain parsing: URLSearchParams has historically been incomplete on React Native. */
function parseQuery(search: string): Record<string, string> {
  const query: Record<string, string> = {};
  for (const pair of search.split('&')) {
    if (!pair) continue;
    const [key = '', value = ''] = pair.split('=');
    query[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, ' '));
  }
  return query;
}

function normalizePath(rawPath: string, baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  if (base && (rawPath === base || rawPath.startsWith(`${base}/`))) {
    return rawPath.slice(base.length) || '/';
  }
  if (/^.*\/api\/v1(\/.*)?$/.test(rawPath)) {
    return rawPath.replace(/^.*\/api\/v1/, '') || '/';
  }
  return rawPath.replace(/^https?:\/\/[^/]+/, '') || '/';
}

function parseJsonBody(rawBody: RequestInit['body']): Record<string, unknown> | Response {
  if (rawBody === undefined || rawBody === null || rawBody === '') return {};
  if (typeof rawBody !== 'string') {
    return fail(400, 'INVALID_JSON', 'Request body must be a JSON object.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return fail(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return fail(400, 'INVALID_JSON', 'Request body must be a JSON object.');
  }
  return parsed as Record<string, unknown>;
}

function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/');
  const b = path.split('/');
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    const segment = a[i] ?? '';
    const value = b[i] ?? '';
    if (segment.startsWith(':')) params[segment.slice(1)] = decodeURIComponent(value);
    else if (segment !== value) return null;
  }
  return params;
}

/** Simulated latency makes loading states visible in development; tests skip it. */
const DEFAULT_LATENCY_MS = process.env.NODE_ENV === 'test' ? 0 : 250;

export function createMockFetch({
  latencyMs = DEFAULT_LATENCY_MS,
  baseUrl = apiBaseUrl,
}: { latencyMs?: number; baseUrl?: string } = {}) {
  return async (url: string, init: RequestInit = {}): Promise<Response> => {
    if (latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, latencyMs));
    // DOMException isn't guaranteed outside browsers, so build the AbortError by hand.
    if (init.signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });

    const withoutHash = url.split('#')[0] ?? '';
    const [fullPath = '', search = ''] = withoutHash.split('?');
    const path = normalizePath(fullPath, baseUrl);
    const method = (init.method ?? 'GET').toUpperCase();
    const headers = new Headers(init.headers);
    const bodyOrError = parseJsonBody(init.body);
    if (bodyOrError instanceof Response) return bodyOrError;

    for (const [routeMethod, pattern, handler] of routes) {
      const params = routeMethod === method ? match(pattern, path) : null;
      if (params) {
        return handler({
          body: bodyOrError,
          query: parseQuery(search),
          params,
          actor: actorFrom(headers),
        });
      }
    }
    return fail(404, 'ROUTE_NOT_FOUND', `Route ${method} ${path} not found`);
  };
}
