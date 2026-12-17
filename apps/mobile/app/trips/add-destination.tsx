import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorMessage } from '../../src/api/client';
import {
  Banner,
  Button,
  Card,
  QueryBoundary,
  RemoteImage,
  StateView,
  Text,
  TextField,
} from '../../src/components';
import { flatten, useDestinations } from '../../src/features/destinations';
import { useAddTripItem } from '../../src/features/trips';
import { first } from '../../src/lib/params';
import { useTheme } from '../../src/theme';

export default function AddDestination() {
  const t = useTheme();
  const tripId = first(useLocalSearchParams<{ tripId: string }>().tripId)!;
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const add = useAddTripItem(tripId);
  useEffect(() => {
    const id = setTimeout(() => setQ(text.trim()), 350);
    return () => clearTimeout(id);
  }, [text]);
  const list = useDestinations({ q: q || undefined, sort: q ? 'relevance' : 'name' });
  const items = flatten(list.data);

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: t.colors.background }}
    >
      <View style={{ padding: t.screenPadding, gap: t.spacing.md }}>
        <Banner
          kind="info"
          message="Adding a place only puts it in your plan. It does not book anything."
        />
        <TextField
          label="Search places"
          value={text}
          onChangeText={setText}
          placeholder="Lalibela, lakes, castles"
        />
      </View>
      <FlatList
        data={items}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{
          padding: t.screenPadding,
          paddingTop: 0,
          gap: t.spacing.md,
          flexGrow: 1,
        }}
        onEndReached={() =>
          list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage()
        }
        ListEmptyComponent={
          <QueryBoundary
            query={list}
            isEmpty
            emptyTitle="No places found"
            emptyBody="Try a different spelling."
          >
            <View />
          </QueryBoundary>
        }
        ListFooterComponent={list.isFetchingNextPage ? <StateView kind="loading" /> : undefined}
        renderItem={({ item }) => (
          <Card
            style={{
              flexDirection: 'row',
              gap: t.spacing.md,
              alignItems: 'center',
              padding: t.spacing.sm,
            }}
          >
            <RemoteImage
              uri={item.coverImageUrl}
              alt={item.name}
              style={{ width: 64, height: 64, borderRadius: t.radius.sm }}
            />
            <View style={{ flex: 1 }}>
              <Text variant="subheading" numberOfLines={2}>
                {item.name}
              </Text>
              <Text variant="caption" color="textMuted">
                {item.region}
              </Text>
            </View>
            <Button
              label={added.has(item.id) ? 'Added' : 'Add'}
              fullWidth={false}
              variant={added.has(item.id) ? 'secondary' : 'primary'}
              loading={busyId === item.id}
              disabled={added.has(item.id)}
              onPress={() => {
                setBusyId(item.id);
                add.mutate(
                  { destinationId: item.id },
                  {
                    onSuccess: () => setAdded((s) => new Set(s).add(item.id)),
                    onError: (e) => Alert.alert('Could not add this place', errorMessage(e)),
                    onSettled: () => setBusyId(null),
                  },
                );
              }}
            />
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
