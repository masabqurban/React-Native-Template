import { useLocalSearchParams } from 'expo-router';

import { useSession } from '@/features/auth';
import { UserDetailScreen } from '@/features/users';

export default function UserDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession();
  if (session.status !== 'signed-in') return null;
  // UI only: the API enforces the same rule on every write.
  return (
    <UserDetailScreen
      id={id}
      canManage={session.user.role === 'admin'}
      isSelf={session.user.id === id}
    />
  );
}
