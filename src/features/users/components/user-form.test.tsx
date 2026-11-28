import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { sessionStore } from '@/features/auth';
import { db } from '@/mocks/db';
import { renderWithProviders, signInAsDemo } from '@/test/utils';

import { UserForm } from './user-form';

describe('UserForm', () => {
  beforeEach(signInAsDemo);
  afterEach(async () => {
    await act(async () => {
      await sessionStore.signOut();
    });
  });

  it('creates a user with the chosen role', async () => {
    const onSaved = jest.fn();
    await renderWithProviders(<UserForm onSaved={onSaved} />);

    await fireEvent.changeText(screen.getByLabelText('Full name'), 'Grace Hopper');
    await fireEvent.changeText(screen.getByLabelText('Email'), 'grace@example.com');
    await fireEvent.press(screen.getByRole('radio', { name: 'Editor' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add user' }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Grace Hopper', role: 'editor' }),
      );
    });
    expect(db.users[0]).toMatchObject({ email: 'grace@example.com', status: 'invited' });
  });

  it('shows a server conflict on the email field', async () => {
    await renderWithProviders(<UserForm onSaved={jest.fn()} />);

    await fireEvent.changeText(screen.getByLabelText('Full name'), 'Someone Else');
    await fireEvent.changeText(screen.getByLabelText('Email'), 'demo@example.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Add user' }));

    expect(await screen.findByText('Another account already uses this email.')).toBeOnTheScreen();
  });

  it('marks the selected role for screen readers', async () => {
    await renderWithProviders(<UserForm onSaved={jest.fn()} />);
    expect(screen.getByRole('radio', { name: 'Viewer' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Admin' })).not.toBeChecked();
  });

  it('syncs sessionStore when editing the signed-in user', async () => {
    const demoUser = db.users.find((u) => u.id === 'usr_0001')!;
    sessionStore.setUser({
      id: demoUser.id,
      name: demoUser.name,
      email: demoUser.email,
      role: demoUser.role,
    });

    const onSaved = jest.fn();
    await renderWithProviders(<UserForm user={demoUser} onSaved={onSaved} />);

    await fireEvent.changeText(screen.getByLabelText('Full name'), 'Demo Updated');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ name: 'Demo Updated' }));
    });
    expect(sessionStore.get()).toEqual({
      status: 'signed-in',
      user: {
        id: 'usr_0001',
        name: 'Demo Updated',
        email: 'demo@example.com',
        role: 'admin',
      },
    });
  });

  it('does not overwrite sessionStore when editing a different user', async () => {
    const demoUser = db.users.find((u) => u.id === 'usr_0001')!;
    const otherUser = db.users.find((u) => u.id === 'usr_0002')!;
    sessionStore.setUser({
      id: demoUser.id,
      name: demoUser.name,
      email: demoUser.email,
      role: demoUser.role,
    });

    const onSaved = jest.fn();
    await renderWithProviders(<UserForm user={otherUser} onSaved={onSaved} />);

    await fireEvent.changeText(screen.getByLabelText('Full name'), 'Ava Updated');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ava Updated' }));
    });
    expect(sessionStore.get()).toEqual({
      status: 'signed-in',
      user: {
        id: 'usr_0001',
        name: 'Demo Admin',
        email: 'demo@example.com',
        role: 'admin',
      },
    });
  });
});
