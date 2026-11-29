import { useId, type Ref } from 'react';
import { TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './text';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  ref?: Ref<TextInputInstance>;
};

/** Labelled input with hint and error text, announced together by screen readers. */
export function TextField({ label, error, hint, className, ref, ...props }: TextFieldProps) {
  const { colors } = useTheme();
  const labelId = useId();
  const description = [hint, error].filter(Boolean).join('. ');

  return (
    <View className="gap-1.5">
      <Text nativeID={labelId} variant="small" weight="500">
        {label}
      </Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityLabelledBy={labelId}
        accessibilityHint={description || undefined}
        aria-invalid={Boolean(error)}
        placeholderTextColor={colors.muted}
        maxFontSizeMultiplier={1.6}
        className={[
          'min-h-12 border rounded-xl px-3 text-base text-text bg-card',
          error ? 'border-danger' : 'border-input',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />
      {hint && !error ? (
        <Text variant="caption" color="muted">
          {hint}
        </Text>
      ) : null}
      {error ? (
        <Text variant="small" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
