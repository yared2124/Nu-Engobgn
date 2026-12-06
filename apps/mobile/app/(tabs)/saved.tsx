import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { DestinationCard, QueryBoundary, Screen, StateView } from '../../src/components';
import { flatten, useFavorites } from '../../src/features/destinations';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function Saved() {
  const t = useTheme();
  const router = useRouter();
  const { status } = useAuth();
  const q = useFavorites();
  if (status !== 'authed') {
    return <Screen><StateView kind="empty" title="Save places you love" body="Log in to build a list of saved places you can open anytime." actionLabel="Log in or sign up" onAction={() => router.push({ pathname: '/(auth)/login', params: { returnTo: '/(tabs)/saved' } })} /></Screen>;
  }
  const items = flatten(q.data);
  return (
    <Screen onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      <QueryBoundary query={q} isEmpty={items.length === 0} emptyTitle="No saved places yet" emptyBody="Tap the heart on any destination to save it here." emptyAction={{ label: 'Explore places', onPress: () => router.push('/(tabs)/explore') }}>
        <View style={{ gap: t.spacing.md }}>{items.map((d) => <DestinationCard key={d.id} d={d} />)}</View>
      </QueryBoundary>
    </Screen>
  );
}
