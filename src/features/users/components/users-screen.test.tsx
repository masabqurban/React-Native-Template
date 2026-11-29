import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, ApiError } from '@/lib/api';
import { db } from '@/mocks/db';
import { renderWithProviders, signInAsDemo } from '@/test/utils';

import { UsersScreen } from './users-screen';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

describe('UsersScreen', () => {
  beforeEach(signInAsDemo);
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('renders initial users and loads the next page on scroll', async () => {
    const page1 = db.users.slice(0, 20);
    const page2 = db.users.slice(20, 40);
    const getSpy = jest
      .spyOn(api, 'get')
      .mockResolvedValueOnce({
        data: page1,
        meta: { page: 1, pageSize: 20, total: 40, totalPages: 2 },
      })
      .mockResolvedValueOnce({
        data: page2,
        meta: { page: 2, pageSize: 20, total: 40, totalPages: 2 },
      });

    await renderWithProviders(<UsersScreen />);

    expect(await screen.findByText(page1[0]!.name)).toBeOnTheScreen();
    expect(getSpy).toHaveBeenCalledWith(
      '/users',
      expect.objectContaining({ query: { page: 1, pageSize: 20 } }),
    );

    const scrollView = screen.root?.queryAll(
      (node) => typeof node.props.onScroll === 'function',
    )[0];
    expect(scrollView).toBeDefined();
    await fireEvent.scroll(scrollView!, {
      nativeEvent: {
        contentOffset: { x: 0, y: 1500 },
        contentSize: { width: 400, height: 2000 },
        layoutMeasurement: { width: 400, height: 900 },
      },
    });

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(
        '/users',
        expect.objectContaining({ query: { page: 2, pageSize: 20 } }),
      );
    });
    expect(await screen.findByText(page2[0]!.name)).toBeOnTheScreen();

    // No third page exists: scrolling again does not trigger another fetch.
    await fireEvent.scroll(scrollView!, {
      nativeEvent: {
        contentOffset: { x: 0, y: 3000 },
        contentSize: { width: 400, height: 3500 },
        layoutMeasurement: { width: 400, height: 900 },
      },
    });
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it('debounces search input and shows an empty state when nothing matches', async () => {
    jest.useFakeTimers();
    const getSpy = jest.spyOn(api, 'get');

    await renderWithProviders(<UsersScreen />);
    await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(1));

    await fireEvent.changeText(screen.getByLabelText('Search users'), '  ava  ');

    // Still debouncing before 300ms: no extra request yet.
    await act(async () => {
      jest.advanceTimersByTime(299);
    });
    expect(getSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(1);
    });

    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith(
        '/users',
        expect.objectContaining({ query: { q: 'ava', page: 1, pageSize: 20 } }),
      );
    });
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    expect((await screen.findAllByText(/^Ava /)).length).toBeGreaterThan(0);

    await fireEvent.changeText(screen.getByLabelText('Search users'), 'no-such-user');
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith(
        '/users',
        expect.objectContaining({ query: { q: 'no-such-user', page: 1, pageSize: 20 } }),
      );
    });
    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    expect(await screen.findByText('No users found')).toBeOnTheScreen();
    expect(screen.getByText('Try a different search or filter.')).toBeOnTheScreen();

    // Clearing to whitespace-only drops the `q` parameter.
    await fireEvent.changeText(screen.getByLabelText('Search users'), '   ');
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith(
        '/users',
        expect.objectContaining({ query: { page: 1, pageSize: 20 } }),
      );
    });
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
  });

  it('queries with status filter chips and combines them with search', async () => {
    jest.useFakeTimers();
    const getSpy = jest.spyOn(api, 'get');

    await renderWithProviders(<UsersScreen />);
    await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(1));

    await fireEvent.press(screen.getByRole('radio', { name: 'Active' }));
    expect(screen.getByRole('radio', { name: 'Active' })).toBeChecked();
    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith(
        '/users',
        expect.objectContaining({ query: { status: 'active', page: 1, pageSize: 20 } }),
      );
    });

    await fireEvent.press(screen.getByRole('radio', { name: 'Invited' }));
    expect(screen.getByRole('radio', { name: 'Invited' })).toBeChecked();
    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith(
        '/users',
        expect.objectContaining({ query: { status: 'invited', page: 1, pageSize: 20 } }),
      );
    });

    await fireEvent.press(screen.getByRole('radio', { name: 'Suspended' }));
    expect(screen.getByRole('radio', { name: 'Suspended' })).toBeChecked();
    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith(
        '/users',
        expect.objectContaining({ query: { status: 'suspended', page: 1, pageSize: 20 } }),
      );
    });

    await fireEvent.changeText(screen.getByLabelText('Search users'), 'ava');
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith(
        '/users',
        expect.objectContaining({
          query: { q: 'ava', status: 'suspended', page: 1, pageSize: 20 },
        }),
      );
    });

    await fireEvent.press(screen.getByRole('radio', { name: 'All' }));
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked();
    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith(
        '/users',
        expect.objectContaining({ query: { q: 'ava', page: 1, pageSize: 20 } }),
      );
    });
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
  });

  it('surfaces pagination errors in the footer with a retry button', async () => {
    const page1 = db.users.slice(0, 20);
    const page2 = db.users.slice(20, 40);
    const getSpy = jest
      .spyOn(api, 'get')
      .mockResolvedValueOnce({
        data: page1,
        meta: { page: 1, pageSize: 20, total: 40, totalPages: 2 },
      })
      .mockRejectedValueOnce(new ApiError('Failed to load page 2.', 503, 'INTERNAL'))
      .mockResolvedValueOnce({
        data: page2,
        meta: { page: 2, pageSize: 20, total: 40, totalPages: 2 },
      });

    await renderWithProviders(<UsersScreen />);

    expect(await screen.findByText(page1[0]!.name)).toBeOnTheScreen();

    // Trigger FlashList pagination to page 2, which fails.
    const scrollView = screen.root?.queryAll(
      (node) => typeof node.props.onScroll === 'function',
    )[0];
    expect(scrollView).toBeDefined();
    await fireEvent.scroll(scrollView!, {
      nativeEvent: {
        contentOffset: { x: 0, y: 1500 },
        contentSize: { width: 400, height: 2000 },
        layoutMeasurement: { width: 400, height: 900 },
      },
    });

    expect(await screen.findByText('Failed to load page 2.')).toBeOnTheScreen();
    const retryButton = screen.getByRole('button', { name: 'Try again' });
    expect(retryButton).toBeOnTheScreen();

    await fireEvent.press(retryButton);

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(3);
      expect(screen.queryByText('Failed to load page 2.')).not.toBeOnTheScreen();
    });
    expect(await screen.findByText(page2[0]!.name)).toBeOnTheScreen();
  });

  it('clears pending search debounce timer on unmount', async () => {
    jest.useFakeTimers();
    const getSpy = jest.spyOn(api, 'get').mockResolvedValue({
      data: db.users.slice(0, 2),
      meta: { page: 1, pageSize: 20, total: 2, totalPages: 1 },
    });

    const { unmount } = await renderWithProviders(<UsersScreen />);
    await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(1));

    await fireEvent.changeText(screen.getByLabelText('Search users'), 'ava');
    await unmount();

    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(getSpy).toHaveBeenCalledTimes(1);
  });
});
