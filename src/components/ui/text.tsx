import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import type { ThemeColors } from '@/theme';

const variantClasses = {
  heading: 'text-[28px] font-bold tracking-[-0.5px]',
  title: 'text-xl font-semibold',
  body: 'text-base',
  small: 'text-sm',
  caption: 'text-xs',
} as const;

const colorClasses: Record<keyof ThemeColors, string> = {
  background: 'text-background',
  card: 'text-card',
  text: 'text-text',
  muted: 'text-muted',
  border: 'text-border',
  input: 'text-input',
  primary: 'text-primary',
  primaryText: 'text-primary-text',
  primarySoft: 'text-primary-soft',
  link: 'text-link',
  danger: 'text-danger',
  dangerSoft: 'text-danger-soft',
  success: 'text-success',
  successSoft: 'text-success-soft',
  warning: 'text-warning',
  warningSoft: 'text-warning-soft',
};

const weightClasses = {
  '400': 'font-normal',
  '500': 'font-medium',
  '600': 'font-semibold',
  '700': 'font-bold',
} as const;

type TextProps = RNTextProps & {
  variant?: keyof typeof variantClasses;
  color?: keyof ThemeColors;
  weight?: keyof typeof weightClasses;
};

/**
 * Themed text. Font scaling stays on so Dynamic Type and Android font size
 * settings are respected; `maxFontSizeMultiplier` keeps layouts from breaking
 * at the very largest sizes.
 */
export function Text({ variant = 'body', color = 'text', weight, className, ...props }: TextProps) {
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      className={[
        variantClasses[variant],
        colorClasses[color],
        weight && weightClasses[weight],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}
