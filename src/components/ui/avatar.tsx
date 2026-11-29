import { View } from 'react-native';

import { initials } from '@/lib/format';

import { Text } from './text';

/** Initials avatar. Decorative: the name is always shown next to it. */
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="items-center justify-center bg-primary-soft"
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      <Text weight="600" color="link" style={{ fontSize: size * 0.36 }} maxFontSizeMultiplier={1}>
        {initials(name)}
      </Text>
    </View>
  );
}
