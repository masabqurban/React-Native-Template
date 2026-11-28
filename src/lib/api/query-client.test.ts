import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

import { connectQueryToDevice } from './query-client';

describe('connectQueryToDevice', () => {
  const originalOs = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOs });
    onlineManager.setOnline(true);
    jest.restoreAllMocks();
  });

  it('skips NetInfo listener on web so native browser listeners handle online state', () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' });
    const netInfoSpy = jest.spyOn(NetInfo, 'addEventListener');
    const appStateSpy = jest.spyOn(AppState, 'addEventListener');

    const cleanup = connectQueryToDevice();
    cleanup();

    expect(netInfoSpy).not.toHaveBeenCalled();
    expect(appStateSpy).not.toHaveBeenCalled();
  });

  it('requires both isConnected and isInternetReachable not to be false on native', () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    let listener: ((state: NetInfoState) => void) | undefined;
    const unsubscribe = jest.fn();
    jest.spyOn(NetInfo, 'addEventListener').mockImplementation((cb) => {
      listener = cb;
      return unsubscribe;
    });
    const removeAppState = jest.fn();
    jest
      .spyOn(AppState, 'addEventListener')
      .mockReturnValue({ remove: removeAppState } as unknown as ReturnType<
        typeof AppState.addEventListener
      >);

    const cleanup = connectQueryToDevice();
    expect(listener).toBeDefined();

    listener!({ isConnected: true, isInternetReachable: false } as NetInfoState);
    expect(onlineManager.isOnline()).toBe(false);

    listener!({ isConnected: false, isInternetReachable: true } as NetInfoState);
    expect(onlineManager.isOnline()).toBe(false);

    listener!({ isConnected: true, isInternetReachable: null } as NetInfoState);
    expect(onlineManager.isOnline()).toBe(true);

    listener!({ isConnected: true, isInternetReachable: true } as NetInfoState);
    expect(onlineManager.isOnline()).toBe(true);

    cleanup();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(removeAppState).toHaveBeenCalledTimes(1);
  });
});
