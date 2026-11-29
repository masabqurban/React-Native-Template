import { useQuery } from '@tanstack/react-query';
import { RefreshControl, ScrollView, View } from 'react-native';

import { ErrorState, LoadingState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { formatNumber, formatPercentChange } from '@/lib/format';
import { useTheme } from '@/theme';

import { dashboardSummaryQueryOptions, type DashboardSummary } from '../api';

/**
 * A dependency-free bar chart. Chart libraries add a lot of native code for a
 * chart this simple. The whole chart is one accessible element that reads the
 * numbers aloud, since bars mean nothing to a screen reader.
 */
function SignupsChart({ data }: { data: DashboardSummary['signups'] }) {
  const max = Math.max(...data.map((point) => point.count), 1);
  const summary = data.map((point) => `${point.month}: ${point.count}`).join(', ');

  return (
    <View
      accessible
      accessibilityLabel={`New signups per month. ${summary}`}
      className="flex-row gap-2 h-[180px] mt-3"
    >
      {data.map((point) => (
        <View key={point.month} className="flex-1 items-center gap-1">
          <Text variant="caption" color="muted">
            {formatNumber(point.count)}
          </Text>
          <View className="flex-1 w-full justify-end">
            <View
              className="w-full rounded-t-lg bg-primary"
              style={{ height: `${(point.count / max) * 100}%` }}
            />
          </View>
          <Text variant="caption" color="muted">
            {point.month}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function DashboardScreen({ firstName }: { firstName: string }) {
  const { colors } = useTheme();
  const summary = useQuery(dashboardSummaryQueryOptions());

  if (summary.isPending) return <LoadingState label="Loading dashboard" />;
  if (summary.isError) {
    return <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />;
  }

  return (
    <ScrollView
      className="bg-background"
      contentContainerClassName="p-4 gap-4"
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl
          refreshing={summary.isRefetching}
          onRefresh={() => void summary.refetch()}
          tintColor={colors.primary}
        />
      }
    >
      <Text color="muted">Welcome back, {firstName}. Here&apos;s what&apos;s happening.</Text>

      <View className="flex-row flex-wrap gap-3">
        {summary.data.stats.map((stat) => {
          const good = stat.key === 'pending' ? stat.change <= 0 : stat.change >= 0;
          return (
            <Card
              key={stat.key}
              className="grow basis-[45%] gap-1"
              accessible
              accessibilityLabel={`${stat.label}: ${formatNumber(stat.value)}, ${formatPercentChange(stat.change)} versus last month`}
            >
              <Text variant="small" color="muted">
                {stat.label}
              </Text>
              <Text variant="heading">{formatNumber(stat.value)}</Text>
              <Text variant="caption" weight="600" color={good ? 'success' : 'danger'}>
                {formatPercentChange(stat.change)} vs last month
              </Text>
            </Card>
          );
        })}
      </View>

      <Card>
        <Text variant="title" accessibilityRole="header">
          New signups
        </Text>
        <Text variant="small" color="muted">
          Last six months
        </Text>
        <SignupsChart data={summary.data.signups} />
      </Card>
    </ScrollView>
  );
}
