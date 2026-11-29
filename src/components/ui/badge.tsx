import { View } from 'react-native';

import { capitalize } from '@/lib/format';
import type { ThemeColors } from '@/theme';

import { Text } from './text';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

const tones: Record<BadgeTone, [backgroundClass: string, text: keyof ThemeColors]> = {
  neutral: ['bg-background', 'muted'],
  primary: ['bg-primary-soft', 'link'],
  success: ['bg-success-soft', 'success'],
  warning: ['bg-warning-soft', 'warning'],
  danger: ['bg-danger-soft', 'danger'],
};

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const [backgroundClass, text] = tones[tone];
  return (
    <View className={`self-start rounded-full px-2 py-0.5 ${backgroundClass}`}>
      <Text variant="caption" weight="600" color={text}>
        {capitalize(label)}
      </Text>
    </View>
  );
}
