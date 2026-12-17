import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, Linking, View, useWindowDimensions } from 'react-native';
import {
  Banner,
  Button,
  Card,
  DestinationMap,
  Icon,
  InfoRow,
  QueryBoundary,
  RemoteImage,
  Screen,
  SectionHeader,
  Text,
} from '../../src/components';
import { buildServiceInclusions } from '../../src/features/serviceHighlights';
import { useService } from '../../src/features/services';
import { useDistanceFromMe } from '../../src/features/useDistanceFromMe';
import { SERVICE_TYPE_LABEL, formatDistance, formatPriceRange } from '../../src/lib/format';
import { openDirections } from '../../src/lib/maps';
import { first } from '../../src/lib/params';
import { useRequireAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function ServiceScreen() {
  const t = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const id = first(useLocalSearchParams<{ id: string }>().id)!;
  const q = useService(id);
  const requireAuth = useRequireAuth();
  const [photoIdx, setPhotoIdx] = useState(0);
  const s = q.data;
  const {
    distanceKm,
    loading: locating,
    requestDistance,
  } = useDistanceFromMe(s?.latitude, s?.longitude);
  const inclusions = s ? buildServiceInclusions(s.details) : null;
  return (
    <Screen
      padded={false}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching && !q.isPending}
      footer={
        s ? (
          <Button
            label="Request to book"
            onPress={() =>
              requireAuth({ verified: true, returnTo: `/services/${id}` }) &&
              router.push({ pathname: '/bookings/new', params: { serviceId: id } })
            }
          />
        ) : undefined
      }
    >
      <Stack.Screen options={{ title: s ? SERVICE_TYPE_LABEL[s.type] : '' }} />
      <QueryBoundary query={q}>
        {s ? (
          <>
            <View>
              {s.images.length > 0 ? (
                <FlatList
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  data={s.images}
                  keyExtractor={(i) => i.url}
                  onMomentumScrollEnd={(e) =>
                    setPhotoIdx(Math.round(e.nativeEvent.contentOffset.x / width))
                  }
                  renderItem={({ item }) => (
                    <RemoteImage uri={item.url} alt={item.alt} style={{ width, height: 280 }} />
                  )}
                />
              ) : (
                <RemoteImage uri={null} style={{ width, height: 240 }} />
              )}
              {s.images.length > 1 ? (
                <View
                  style={{
                    position: 'absolute',
                    bottom: 36,
                    right: t.spacing.lg,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: t.radius.full,
                    backgroundColor: t.colors.scrim,
                  }}
                >
                  <Text
                    variant="caption"
                    style={{ color: t.colors.heroText, fontSize: 11, lineHeight: 15 }}
                  >
                    {photoIdx + 1} / {s.images.length}
                  </Text>
                </View>
              ) : null}
            </View>
            <View
              style={{
                marginTop: -24,
                borderTopLeftRadius: t.radius.xl,
                borderTopRightRadius: t.radius.xl,
                backgroundColor: t.colors.background,
                padding: t.screenPadding,
                paddingTop: t.spacing.xl,
                gap: t.spacing.lg,
              }}
            >
              <View style={{ gap: t.spacing.sm }}>
                <View
                  style={{
                    alignSelf: 'flex-start',
                    backgroundColor: t.colors.primarySoft,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: t.radius.full,
                  }}
                >
                  <Text variant="overline" style={{ color: t.colors.primaryOnSoft }}>
                    {SERVICE_TYPE_LABEL[s.type]}
                  </Text>
                </View>
                <Text variant="display" accessibilityRole="header">
                  {s.name}
                </Text>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
                >
                  <Text color="textMuted">{s.provider.name}</Text>
                  {s.provider.isVerified ? (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        backgroundColor: t.colors.primarySoft,
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: t.radius.full,
                      }}
                    >
                      <Icon name="checkmark-circle" size={14} color="primary" />
                      <Text
                        variant="caption"
                        style={{ color: t.colors.primaryOnSoft, fontSize: 11, lineHeight: 14 }}
                      >
                        Verified by Nu Engobgn
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Card
                  style={{
                    paddingVertical: t.spacing.md,
                    paddingHorizontal: t.spacing.lg,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View>
                    <Text variant="overline" color="textMuted">
                      Indicative rate
                    </Text>
                    <Text variant="heading" color="primary">
                      {formatPriceRange(s.priceFromEtb, s.priceToEtb)}
                    </Text>
                  </View>
                  <Icon name="pricetag-outline" size={22} color="primary" />
                </Card>
              </View>
              <Banner
                kind="info"
                title="This is a request, not an instant booking"
                message="Our team checks availability with the provider and confirms or declines your request. No payment is taken in the app."
              />
              <Text>{s.description}</Text>
              {inclusions && (inclusions.included.length > 0 || inclusions.excluded.length > 0) ? (
                <Card style={{ gap: t.spacing.md }}>
                  <Text variant="heading">What's included</Text>
                  {inclusions.included.length > 0 ? (
                    <View style={{ gap: t.spacing.sm }}>
                      {inclusions.included.map((item) => (
                        <View
                          key={item}
                          style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
                        >
                          <View style={{ paddingTop: 2 }}>
                            <Icon name="checkmark-circle" size={18} color="primary" />
                          </View>
                          <Text style={{ flex: 1 }}>{item}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                  {inclusions.excluded.length > 0 ? (
                    <>
                      {inclusions.included.length > 0 ? (
                        <View style={{ height: 1, backgroundColor: t.colors.border }} />
                      ) : null}
                      <View style={{ gap: t.spacing.sm }}>
                        <Text variant="label" color="textMuted">
                          Not included
                        </Text>
                        {inclusions.excluded.map((item) => (
                          <View
                            key={item}
                            style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
                          >
                            <View style={{ paddingTop: 2 }}>
                              <Icon name="close-circle-outline" size={18} color="accentText" />
                            </View>
                            <Text color="textMuted" style={{ flex: 1 }}>
                              {item}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </>
                  ) : null}
                </Card>
              ) : null}
              {s.details.kind === 'TOUR_PACKAGE' && s.details.itinerary.length > 0 ? (
                <Card style={{ gap: t.spacing.md }}>
                  <Text variant="heading">Day-by-day itinerary</Text>
                  <View style={{ gap: t.spacing.sm }}>
                    {s.details.itinerary.map((stop) => (
                      <View
                        key={stop.day}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}
                      >
                        <View
                          style={{
                            minWidth: 56,
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: t.radius.full,
                            backgroundColor: t.colors.primarySoft,
                            alignItems: 'center',
                          }}
                        >
                          <Text variant="label" style={{ color: t.colors.primaryOnSoft }}>
                            Day {stop.day}
                          </Text>
                        </View>
                        <Text style={{ flex: 1 }}>{stop.title}</Text>
                      </View>
                    ))}
                  </View>
                </Card>
              ) : null}
              <Card style={{ gap: t.spacing.lg }}>
                <Text variant="heading">Details</Text>
                <InfoRow icon="people-outline" label="Maximum guests" value={String(s.maxGuests)} />
                {s.details.kind === 'HOTEL' ? (
                  <>
                    <InfoRow
                      icon="star-outline"
                      label="Star rating"
                      value={s.details.starRating ? `${s.details.starRating} stars` : null}
                    />
                    <InfoRow
                      icon="time-outline"
                      label="Check-in / check-out"
                      value={
                        s.details.checkInTime
                          ? `${s.details.checkInTime} / ${s.details.checkOutTime ?? ''}`
                          : null
                      }
                    />
                  </>
                ) : null}
                {s.details.kind === 'TOUR_GUIDE' ? (
                  <>
                    <InfoRow
                      icon="language-outline"
                      label="Languages"
                      value={s.details.languages.join(', ')}
                    />
                    <InfoRow
                      icon="ribbon-outline"
                      label="Specialties"
                      value={s.details.specialties.join(', ')}
                    />
                    <InfoRow
                      icon="card-outline"
                      label="Licence number"
                      value={s.details.licenseNo}
                    />
                  </>
                ) : null}
                {s.details.kind === 'TOUR_PACKAGE' ? (
                  <InfoRow
                    icon="calendar-outline"
                    label="Duration"
                    value={`${s.details.durationDays} days`}
                  />
                ) : null}
                <InfoRow
                  icon="document-text-outline"
                  label="Cancellation"
                  value={s.cancellationNote}
                />
              </Card>
              <View style={{ gap: t.spacing.sm }}>
                <SectionHeader title="Contact" />
                <Card style={{ gap: t.spacing.sm }}>
                  {s.address ? (
                    <InfoRow icon="location-outline" label="Address" value={s.address} />
                  ) : null}
                  {s.phone ? (
                    <Button
                      label={`Call ${s.phone}`}
                      variant="secondary"
                      onPress={() => void Linking.openURL(`tel:${s.phone}`)}
                      leading={<Icon name="call-outline" size={20} color="primary" />}
                    />
                  ) : null}
                  {s.email ? (
                    <Button
                      label="Email the provider"
                      variant="secondary"
                      onPress={() => void Linking.openURL(`mailto:${s.email}`)}
                      leading={<Icon name="mail-outline" size={20} color="primary" />}
                    />
                  ) : null}
                  {s.website ? (
                    <Button
                      label="Visit website"
                      variant="ghost"
                      onPress={() => void Linking.openURL(s.website!)}
                    />
                  ) : null}
                </Card>
              </View>
              {s.latitude != null && s.longitude != null ? (
                <View style={{ gap: t.spacing.sm }}>
                  <SectionHeader
                    title="Location & directions"
                    subtitle={
                      distanceKm != null
                        ? `${formatDistance(distanceKm)} from you`
                        : (s.address ?? s.region)
                    }
                    actionLabel={
                      distanceKm == null ? (locating ? 'Locating...' : 'Distance') : undefined
                    }
                    onAction={distanceKm == null ? () => void requestDistance() : undefined}
                  />
                  <View
                    style={{
                      borderRadius: t.radius.md,
                      overflow: 'hidden',
                      borderWidth: 1,
                      borderColor: t.colors.border,
                    }}
                  >
                    <DestinationMap
                      single
                      points={[
                        {
                          id: s.id,
                          title: s.provider.name,
                          latitude: s.latitude,
                          longitude: s.longitude,
                        },
                      ]}
                      style={{ height: 180 }}
                    />
                  </View>
                  <Button
                    label="Get directions in Maps"
                    variant="secondary"
                    leading={<Icon name="navigate-outline" size={20} color="primary" />}
                    onPress={() => void openDirections(s.latitude!, s.longitude!, s.provider.name)}
                  />
                </View>
              ) : null}
            </View>
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
