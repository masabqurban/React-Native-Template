import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView as RNSafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { Text } from '@/components/ui/text';
import { SignInForm } from '@/features/auth';

const SafeAreaView = withUniwind(RNSafeAreaView);

export default function SignInScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerClassName="grow justify-center p-6 gap-8"
          keyboardShouldPersistTaps="handled"
        >
          <View className="items-center gap-2">
            <View className="w-14 h-14 rounded-2xl bg-primary items-center justify-center mb-2">
              <Text
                weight="700"
                color="primaryText"
                className="text-[28px]"
                maxFontSizeMultiplier={1}
              >
                A
              </Text>
            </View>
            <Text variant="heading" accessibilityRole="header">
              Sign in
            </Text>
            <Text color="muted">Welcome back to Acme.</Text>
          </View>
          <SignInForm />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
