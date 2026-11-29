import { Pressable, View } from 'react-native';

import { Text } from './text';

type Option<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
};

/** Single choice from a few options, exposed to screen readers as a radio group. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View className="gap-1.5">
      <Text variant="small" weight="500">
        {label}
      </Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        className="flex-row rounded-xl border border-border bg-background p-[3px]"
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(option.value)}
              className={[
                'flex-1 min-h-10 items-center justify-center rounded-lg',
                selected && 'bg-card',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <Text
                variant="small"
                weight={selected ? '600' : '400'}
                color={selected ? 'text' : 'muted'}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
