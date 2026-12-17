import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { timeAgo } from '../lib/dates';
import { useTheme } from '../theme';
import type { ReviewDto } from '../types/api';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';
import { RatingStars } from './RatingStars';
import { RemoteImage } from './RemoteImage';
import { Text } from './Text';

export interface ReviewCardProps {
  review: ReviewDto;
  onToggleHelpful?: (id: string) => void;
  onReport?: (id: string) => void;
  onEdit?: () => void;
  onDelete?: () => void;
  backgroundColor?: string;
}

/** Displays a traveler review with verified-stay badge, photo thumbnails, and helpful voting. */
export function ReviewCard({
  review,
  onToggleHelpful,
  onReport,
  onEdit,
  onDelete,
  backgroundColor,
}: ReviewCardProps) {
  const t = useTheme();
  const authorLabel = review.isMine ? 'You' : review.authorName;

  return (
    <Card
      style={{
        gap: t.spacing.sm + 2,
        ...(review.isMine ? { borderColor: t.colors.primary, borderWidth: 1.5 } : null),
        ...(backgroundColor ? { backgroundColor } : null),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: t.colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text variant="label" color="primaryOnSoft">
            {authorLabel.trim().charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Text variant="label">{authorLabel}</Text>
            {review.verifiedStay ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                  backgroundColor: t.colors.primarySoft,
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                  borderRadius: t.radius.full,
                }}
              >
                <Icon name="checkmark-circle" size={12} color="primary" />
                <Text
                  variant="caption"
                  style={{ color: t.colors.primaryOnSoft, fontSize: 10, lineHeight: 13 }}
                >
                  Verified traveler
                </Text>
              </View>
            ) : null}
          </View>
          <Text variant="caption" color="textMuted">
            {timeAgo(review.createdAt)}
          </Text>
        </View>
        <RatingStars value={review.rating} size={14} />
      </View>

      {review.comment ? <Text>{review.comment}</Text> : null}

      {review.photos.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: t.spacing.sm }}
        >
          {review.photos.map((uri, idx) => (
            <RemoteImage
              key={`${uri}-${idx}`}
              uri={uri}
              alt={`${authorLabel} review photo ${idx + 1}`}
              style={{ width: 88, height: 88, borderRadius: t.radius.md }}
            />
          ))}
        </ScrollView>
      ) : null}

      {review.status !== 'PUBLISHED' ? (
        <Text variant="caption" color="accentText">
          {review.status === 'PENDING' ? 'Waiting for moderation' : 'Hidden'}
        </Text>
      ) : null}

      {review.isMine ? (
        <View style={{ gap: t.spacing.sm }}>
          {review.helpfulCount > 0 ? (
            <Text variant="caption" color="textMuted">
              {review.helpfulCount}{' '}
              {review.helpfulCount === 1 ? 'traveler found' : 'travelers found'} this helpful
            </Text>
          ) : null}
          {onEdit || onDelete ? (
            <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
              {onEdit ? (
                <Button label="Edit" variant="secondary" fullWidth={false} onPress={onEdit} />
              ) : null}
              {onDelete ? (
                <Button label="Delete" variant="ghost" fullWidth={false} onPress={onDelete} />
              ) : null}
            </View>
          ) : null}
        </View>
      ) : onToggleHelpful || onReport ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: t.spacing.sm,
            paddingTop: 2,
          }}
        >
          {onToggleHelpful ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: review.viewerFoundHelpful }}
              accessibilityLabel={`Helpful${review.helpfulCount > 0 ? ` (${review.helpfulCount})` : ''}`}
              onPress={() => onToggleHelpful(review.id)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: t.radius.full,
                backgroundColor: review.viewerFoundHelpful
                  ? t.colors.primarySoft
                  : t.colors.background,
                borderWidth: 1,
                borderColor: review.viewerFoundHelpful ? t.colors.primary : t.colors.border,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <Icon
                name={review.viewerFoundHelpful ? 'thumbs-up' : 'thumbs-up-outline'}
                size={14}
                color={review.viewerFoundHelpful ? 'primary' : 'textMuted'}
              />
              <Text
                variant="caption"
                style={{
                  color: review.viewerFoundHelpful ? t.colors.primaryOnSoft : t.colors.textMuted,
                }}
              >
                {review.helpfulCount > 0 ? `Helpful (${review.helpfulCount})` : 'Helpful'}
              </Text>
            </Pressable>
          ) : (
            <View />
          )}
          {onReport ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Report review"
              onPress={() => onReport(review.id)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: t.radius.full,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Icon name="flag-outline" size={14} color="textMuted" />
              <Text variant="caption" color="textMuted">
                Report
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
