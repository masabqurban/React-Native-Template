import { View, type ViewProps } from 'react-native';

export function Card({ className, ...props }: ViewProps) {
  return (
    <View
      className={['rounded-2xl border border-border bg-card p-4 gap-2', className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}
