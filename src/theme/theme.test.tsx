import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SystemUI from 'expo-system-ui';
import { Platform, Pressable, Text } from 'react-native';
import { Uniwind } from 'uniwind';

import { darkColors, lightColors, ThemeProvider, useTheme } from './index';

function ThemeProbe() {
  const { scheme, setPreference } = useTheme();
  return (
    <>
      <Text testID="scheme">{scheme}</Text>
      <Pressable accessibilityRole="button" onPress={() => setPreference('dark')}>
        <Text>Dark</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setPreference('light')}>
        <Text>Light</Text>
      </Pressable>
    </>
  );
}

describe('ThemeProvider', () => {
  const originalOs = Platform.OS;

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    Platform.OS = originalOs;
  });

  afterEach(() => {
    Platform.OS = originalOs;
  });

  it('syncs the root SystemUI background color on native when theme changes', async () => {
    Platform.OS = 'ios';
    const setThemeSpy = jest.spyOn(Uniwind, 'setTheme');
    await render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(SystemUI.setBackgroundColorAsync).toHaveBeenCalledWith(lightColors.background);
      expect(setThemeSpy).toHaveBeenCalledWith('system');
    });

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Dark' }));
    });

    await waitFor(() => {
      expect(screen.getByTestId('scheme')).toHaveTextContent('dark');
      expect(SystemUI.setBackgroundColorAsync).toHaveBeenCalledWith(darkColors.background);
      expect(setThemeSpy).toHaveBeenCalledWith('dark');
    });

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Light' }));
    });

    await waitFor(() => {
      expect(screen.getByTestId('scheme')).toHaveTextContent('light');
      expect(SystemUI.setBackgroundColorAsync).toHaveBeenLastCalledWith(lightColors.background);
      expect(setThemeSpy).toHaveBeenLastCalledWith('light');
    });
  });

  it('does not call SystemUI.setBackgroundColorAsync on web', async () => {
    Platform.OS = 'web';
    const setThemeSpy = jest.spyOn(Uniwind, 'setTheme');
    await render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('scheme')).toHaveTextContent('light');
      expect(setThemeSpy).toHaveBeenCalledWith('system');
    });
    expect(SystemUI.setBackgroundColorAsync).not.toHaveBeenCalled();
  });
});
