import { Link, Stack } from 'expo-router';
import { Pressable, View } from 'react-native';

import { EmptyState } from '@/components/states';
import { Text } from '@/components/ui/text';

/** Shown for unknown deep links, e.g. `acme://does-not-exist`. */
export default function NotFoundScreen() {
  return (
    <View className="flex-1 pb-8 items-center bg-background">
      <Stack.Screen options={{ title: 'Not found', headerShown: true }} />
      <EmptyState
        icon="help-circle-outline"
        title="Page not found"
        message="This link doesn't lead anywhere."
      />
      <Link href="/" asChild>
        <Pressable accessibilityRole="link" className="p-3 active:opacity-80">
          <Text color="link" weight="600">
            Go to the home screen
          </Text>
        </Pressable>
      </Link>
    </View>
  );
}
