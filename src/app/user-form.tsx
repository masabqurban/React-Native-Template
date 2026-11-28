import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { ErrorState, LoadingState } from '@/components/states';
import { useSession } from '@/features/auth';
import { UserForm, userQueryOptions, type User } from '@/features/users';
import { ApiError } from '@/lib/api';
import { space, useTheme } from '@/theme';

/** Modal for creating (`/user-form`) or editing (`/user-form?id=…`) a user. */
export default function UserFormModal() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const session = useSession();
  const existing = useQuery({
    ...userQueryOptions(id ?? ''),
    enabled: session.status === 'signed-in' && Boolean(id),
  });

  if (session.status !== 'signed-in') return null;

  const screenHeader = <Stack.Screen options={{ title: id ? 'Edit user' : 'Add user' }} />;

  if (session.user.role !== 'admin') {
    return (
      <>
        {screenHeader}
        <ErrorState error={new ApiError('Only admins can manage users.', 403, 'FORBIDDEN')} />
      </>
    );
  }
  if (id && existing.isPending) {
    return (
      <>
        {screenHeader}
        <LoadingState />
      </>
    );
  }
  if (id && existing.isError) {
    return (
      <>
        {screenHeader}
        <ErrorState error={existing.error} onRetry={() => void existing.refetch()} />
      </>
    );
  }

  const onSaved = (_user: User) => {
    if (router.canGoBack()) router.back();
    else router.replace('/users');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {screenHeader}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <UserForm key={id ?? 'new'} user={existing.data} onSaved={onSaved} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg },
});
