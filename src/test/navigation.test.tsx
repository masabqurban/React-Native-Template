import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen as rntlScreen } from '@testing-library/react-native';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { ErrorBoundary } from '@/app/_layout';
import { sessionStore } from '@/features/auth';
import { darkColors } from '@/theme';

/**
 * Integration test over the real route files in src/app. It lives outside
 * src/app on purpose: every file in there becomes a route and gets bundled.
 * Covers: auth guards,
 * sign-in, tabs and the users list, all against the in-app mock API.
 */
describe('app navigation', () => {
  afterEach(async () => {
    await AsyncStorage.clear();
    await act(async () => {
      await sessionStore.signOut();
    });
  });

  it('sends signed-out users to sign-in, then into the app', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });

    expect(await screen.findByRole('header', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/sign-in');

    await fireEvent.changeText(screen.getByLabelText('Email'), 'demo@example.com');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'password123');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

    // The guard flips and Expo Router redirects to the dashboard.
    expect(await screen.findByText(/Welcome back, Demo/)).toBeOnTheScreen();
    expect(screen).toHavePathname('/');
  });

  it('keeps signed-in users out of the sign-in screen and lists users', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await fireEvent.changeText(await screen.findByLabelText('Email'), 'demo@example.com');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'password123');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText(/Welcome back/);

    // Tab items are buttons labelled "Users, tab, 2 of 3" for screen readers.
    await fireEvent.press(screen.getByRole('button', { name: /^Users, tab/ }));
    await waitFor(() => {
      expect(screen).toHavePathname('/users');
    });
    // Newest first: the most recently created seed user heads the list.
    expect(await screen.findByRole('button', { name: /^Ava Turner/ })).toBeOnTheScreen();
  });

  it('renders ErrorBoundary with the active theme background color', async () => {
    await AsyncStorage.setItem('settings.theme', 'dark');
    const retry = jest.fn(() => Promise.resolve());

    await render(<ErrorBoundary error={new Error('Boom')} retry={retry} />);

    expect(await rntlScreen.findByText('Something went wrong')).toBeOnTheScreen();
    await waitFor(() => {
      const tree = rntlScreen.toJSON();
      expect(tree).not.toBeNull();
      expect(Array.isArray(tree) ? tree[0]?.props.style : tree?.props.style).toEqual({
        flex: 1,
        backgroundColor: darkColors.background,
      });
    });

    await fireEvent.press(rntlScreen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
