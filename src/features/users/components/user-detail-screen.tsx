import { useQuery } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { ErrorState, LoadingState } from '@/components/states';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { errorMessage } from '@/lib/api';
import { confirm, notify } from '@/lib/dialogs';
import { formatDate } from '@/lib/format';

import { useDeleteUser, userQueryOptions } from '../api';
import { UserRoleBadge, UserStatusBadge } from './user-badges';

export function UserDetailScreen({
  id,
  canManage,
  isSelf = false,
}: {
  id: string;
  canManage: boolean;
  isSelf?: boolean;
}) {
  const router = useRouter();
  const user = useQuery(userQueryOptions(id));
  const deleteUser = useDeleteUser();

  if (user.isPending) return <LoadingState label="Loading user" />;
  if (user.isError) return <ErrorState error={user.error} onRetry={() => void user.refetch()} />;

  const { data } = user;

  const confirmDelete = async () => {
    const confirmed = await confirm({
      title: 'Delete user?',
      message: `${data.name} will lose access immediately. This can't be undone.`,
      confirmText: 'Delete',
      destructive: true,
    });
    if (!confirmed) return;
    deleteUser.mutate(data, {
      onSuccess: () => router.back(),
      onError: (error) => notify("Couldn't delete user", errorMessage(error)),
    });
  };

  const fields = [
    { label: 'Email', value: data.email },
    { label: 'Joined', value: formatDate(data.createdAt) },
    { label: 'Last active', value: data.lastActiveAt ? formatDate(data.lastActiveAt) : 'Never' },
  ];

  return (
    <ScrollView
      className="bg-background"
      contentContainerClassName="p-4 gap-6"
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: data.name }} />

      <View className="items-center gap-2">
        <Avatar name={data.name} size={72} />
        <Text variant="title" accessibilityRole="header">
          {data.name}
        </Text>
        <View className="flex-row gap-2">
          <UserRoleBadge role={data.role} />
          <UserStatusBadge status={data.status} />
        </View>
      </View>

      <Card>
        {fields.map((field) => (
          <View key={field.label} className="gap-0.5 py-1" accessible>
            <Text variant="small" color="muted">
              {field.label}
            </Text>
            <Text>{field.value}</Text>
          </View>
        ))}
      </Card>

      {canManage ? (
        <View className="gap-3">
          <Button
            title="Edit user"
            variant="secondary"
            onPress={() => router.push({ pathname: '/user-form', params: { id: data.id } })}
          />
          {!isSelf ? (
            <Button
              title="Delete user"
              variant="danger"
              loading={deleteUser.isPending}
              onPress={() => void confirmDelete()}
            />
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}
