import { queryClient, refreshSession, tokenStore } from '@/lib/api';

import { sessionStore } from './session-store';

const DEMO_USER = {
  id: 'usr_0001',
  name: 'Demo Admin',
  email: 'demo@example.com',
  role: 'admin' as const,
};

describe('sessionStore', () => {
  afterEach(async () => {
    await sessionStore.signOut();
    jest.restoreAllMocks();
  });

  it('clears queryClient on signOut', async () => {
    sessionStore.setUser(DEMO_USER);
    queryClient.setQueryData(['dashboard', 'summary'], { total: 42 });
    const cancelSpy = jest.spyOn(queryClient, 'cancelQueries');
    const clearSpy = jest.spyOn(queryClient, 'clear');

    await sessionStore.signOut();

    expect(sessionStore.get()).toEqual({ status: 'signed-out' });
    expect(cancelSpy).toHaveBeenCalled();
    expect(clearSpy).toHaveBeenCalled();
    expect(queryClient.getQueryData(['dashboard', 'summary'])).toBeUndefined();
  });

  it('clears queryClient when auth fails on an expired/invalid refresh', async () => {
    sessionStore.setUser(DEMO_USER);
    queryClient.setQueryData(['users', 'list'], [{ id: 'usr_0001' }]);
    const clearSpy = jest.spyOn(queryClient, 'clear');

    // No refresh token in store -> refreshSession() notifies auth failure listeners.
    await tokenStore.clear();
    await expect(refreshSession()).resolves.toBe(false);

    expect(sessionStore.get()).toEqual({ status: 'signed-out' });
    expect(clearSpy).toHaveBeenCalled();
    expect(queryClient.getQueryData(['users', 'list'])).toBeUndefined();
  });

  it('falls back to signed-out when restore encounters a storage error', async () => {
    jest.spyOn(tokenStore, 'getRefresh').mockRejectedValueOnce(new Error('Storage unavailable'));

    await sessionStore.restore();

    expect(sessionStore.get()).toEqual({ status: 'signed-out' });
  });
});
