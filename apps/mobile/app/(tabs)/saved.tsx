import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import {
  DestinationCard,
  Icon,
  QueryBoundary,
  Screen,
  StateView,
  Text,
} from '../../src/components';
import { flatten, useFavorites } from '../../src/features/destinations';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function Saved() {
  const t = useTheme();
  const router = useRouter();
  const { status } = useAuth();
  const q = useFavorites();
  if (status !== 'authed') {
    return (
      <Screen mintWash tabBarSpace>
        <StateView
          kind="empty"
          title="Save places you love"
          body="Log in to build a personal wishlist of Ethiopian destinations you can open anytime."
          actionLabel="Log in or sign up"
          onAction={() =>
            router.push({ pathname: '/(auth)/login', params: { returnTo: '/(tabs)/saved' } })
          }
        />
      </Screen>
    );
  }
  const items = flatten(q.data);
  return (
    <Screen mintWash tabBarSpace onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      <QueryBoundary
        query={q}
        isEmpty={items.length === 0}
        emptyTitle="No saved places yet"
        emptyBody="Tap the heart on any destination to save it here."
        emptyAction={{ label: 'Explore places', onPress: () => router.push('/(tabs)/explore') }}
      >
        <View style={{ gap: t.spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: t.colors.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="heart" size={16} color="accent" />
            </View>
            <Text variant="label" color="textMuted">
              {items.length} {items.length === 1 ? 'saved destination' : 'saved destinations'}
            </Text>
          </View>
          {items.map((d) => (
            <DestinationCard key={d.id} d={d} />
          ))}
        </View>
      </QueryBoundary>
    </Screen>
  );
}
