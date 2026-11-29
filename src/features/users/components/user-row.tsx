import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/theme';

import type { User } from '../schemas';
import { UserStatusBadge } from './user-badges';

type UserRowProps = { user: User; onPress: (user: User) => void };

/** One list row. Memoised because long lists re-render rows often while scrolling. */
export const UserRow = memo(function UserRow({ user, onPress }: UserRowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${user.name}, ${user.email}, ${user.role}, ${user.status}`}
      accessibilityHint="Opens the user's details"
      onPress={() => onPress(user)}
      className="flex-row items-center gap-3 px-4 py-3 min-h-16 bg-card active:bg-background"
    >
      <Avatar name={user.name} />
      <View className="flex-1 gap-0.5">
        <Text weight="600" numberOfLines={1}>
          {user.name}
        </Text>
        <Text variant="small" color="muted" numberOfLines={1}>
          {user.email}
        </Text>
      </View>
      <UserStatusBadge status={user.status} />
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
});
