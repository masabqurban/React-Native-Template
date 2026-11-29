import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';

import { useTheme, type ThemeColors } from '@/theme';

import { Text } from './text';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

type ButtonProps = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
};

const variantStyles: Record<Variant, { containerClass: string; textColor: keyof ThemeColors }> = {
  primary: { containerClass: 'bg-primary border-primary', textColor: 'primaryText' },
  danger: { containerClass: 'bg-danger-soft border-danger-soft', textColor: 'danger' },
  secondary: { containerClass: 'bg-card border-border', textColor: 'text' },
  ghost: { containerClass: 'bg-transparent border-transparent', textColor: 'link' },
};

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const { colors } = useTheme();
  const tone = variantStyles[variant];
  const isDisabled = Boolean(disabled) || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={[
        'min-h-12 px-4 rounded-xl border flex-row items-center justify-center gap-2 active:opacity-80 disabled:opacity-50',
        tone.containerClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? <ActivityIndicator color={colors[tone.textColor]} /> : null}
      <Text weight="600" color={tone.textColor}>
        {title}
      </Text>
    </Pressable>
  );
}
