import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { FlatList, Linking, View, useWindowDimensions } from 'react-native';
import { Banner, Button, Card, DestinationMap, Icon, InfoRow, QueryBoundary, RemoteImage, Screen, SectionHeader, Text } from '../../src/components';
import { useService } from '../../src/features/services';
import { SERVICE_TYPE_LABEL, formatPriceRange } from '../../src/lib/format';
import { first } from '../../src/lib/params';
import { useRequireAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

const bullet = (items: string[]) => items.map((x) => `• ${x}`).join('\n');

export default function ServiceScreen() {
  const t = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const id = first(useLocalSearchParams<{ id: string }>().id)!;
  const q = useService(id);
  const requireAuth = useRequireAuth();
  const s = q.data;
  return (
    <Screen padded={false} onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending} footer={s ? <Button label="Request to book" onPress={() => requireAuth({ verified: true, returnTo: `/services/${id}` }) && router.push({ pathname: '/bookings/new', params: { serviceId: id } })} /> : undefined}>
      <Stack.Screen options={{ title: s ? SERVICE_TYPE_LABEL[s.type] : '' }} />
      <QueryBoundary query={q}>
        {s ? (
          <>
            {s.images.length > 0 ? <FlatList horizontal pagingEnabled showsHorizontalScrollIndicator={false} data={s.images} keyExtractor={(i) => i.url} renderItem={({ item }) => <RemoteImage uri={item.url} alt={item.alt} style={{ width, height: 240 }} />} /> : <RemoteImage uri={null} style={{ width, height: 200 }} />}
            <View style={{ padding: t.screenPadding, gap: t.spacing.lg }}>
              <View style={{ gap: 4 }}>
                <Text variant="label" color="primary">{SERVICE_TYPE_LABEL[s.type]}</Text>
                <Text variant="title" accessibilityRole="header">{s.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text color="textMuted">{s.provider.name}</Text>
                  {s.provider.isVerified ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Icon name="checkmark-circle" size={16} color="primary" /><Text variant="caption" color="primary">Verified by Nu Engobgn</Text></View> : null}
                </View>
                <Text variant="subheading">{formatPriceRange(s.priceFromEtb, s.priceToEtb)}</Text>
              </View>
              <Banner kind="info" title="This is a request, not an instant booking" message="Our team checks availability with the provider and confirms or declines your request. No payment is taken in the app." />
              <Text>{s.description}</Text>
              <Card style={{ gap: t.spacing.lg }}>
                <Text variant="heading">Details</Text>
                <InfoRow icon="people-outline" label="Maximum guests" value={String(s.maxGuests)} />
                {s.details.kind === 'HOTEL' ? (<>
                  <InfoRow icon="star-outline" label="Star rating" value={s.details.starRating ? `${s.details.starRating} stars` : null} />
                  <InfoRow icon="time-outline" label="Check-in / check-out" value={s.details.checkInTime ? `${s.details.checkInTime} / ${s.details.checkOutTime ?? ''}` : null} />
                  <InfoRow icon="list-outline" label="Amenities" value={bullet(s.details.amenities)} />
                </>) : null}
                {s.details.kind === 'TOUR_GUIDE' ? (<>
                  <InfoRow icon="language-outline" label="Languages" value={s.details.languages.join(', ')} />
                  <InfoRow icon="ribbon-outline" label="Specialties" value={s.details.specialties.join(', ')} />
                  <InfoRow icon="card-outline" label="Licence number" value={s.details.licenseNo} />
                </>) : null}
                {s.details.kind === 'TOUR_PACKAGE' ? (<>
                  <InfoRow icon="calendar-outline" label="Duration" value={`${s.details.durationDays} days`} />
                  <InfoRow icon="checkmark-done-outline" label="Included" value={bullet(s.details.inclusions)} />
                  <InfoRow icon="close-circle-outline" label="Not included" value={bullet(s.details.exclusions)} />
                  <InfoRow icon="map-outline" label="Itinerary" value={s.details.itinerary.map((d) => `Day ${d.day}: ${d.title}`).join('\n')} />
                </>) : null}
                <InfoRow icon="document-text-outline" label="Cancellation" value={s.cancellationNote} />
              </Card>
              <View style={{ gap: t.spacing.sm }}>
                <SectionHeader title="Contact" />
                <Card style={{ gap: t.spacing.sm }}>
                  {s.address ? <InfoRow icon="location-outline" label="Address" value={s.address} /> : null}
                  {s.phone ? <Button label={`Call ${s.phone}`} variant="secondary" onPress={() => void Linking.openURL(`tel:${s.phone}`)} leading={<Icon name="call-outline" size={20} color="primary" />} /> : null}
                  {s.email ? <Button label="Email the provider" variant="secondary" onPress={() => void Linking.openURL(`mailto:${s.email}`)} leading={<Icon name="mail-outline" size={20} color="primary" />} /> : null}
                  {s.website ? <Button label="Visit website" variant="ghost" onPress={() => void Linking.openURL(s.website!)} /> : null}
                </Card>
              </View>
              {s.latitude != null && s.longitude != null ? <DestinationMap single points={[{ id: s.id, title: s.provider.name, latitude: s.latitude, longitude: s.longitude }]} style={{ height: 160 }} /> : null}
            </View>
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
