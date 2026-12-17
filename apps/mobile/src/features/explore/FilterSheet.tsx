import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Button, Chip, Icon, Text } from '../../components';
import { useTheme } from '../../theme';
import { useRegions } from '../destinations';

export type SortKey = 'relevance' | 'rating' | 'name' | 'newest' | 'distance';
export interface Filters {
  region?: string;
  minRating?: number;
  sort: SortKey;
}
export const DEFAULT_FILTERS: Filters = { sort: 'rating' };

/** Filter and sort sheet (FR-SRCH-02). Distance sorting is only offered once the user shared their location. */
export function FilterSheet({
  visible,
  value,
  hasLocation,
  onApply,
  onClose,
  onRequestLocation,
}: {
  visible: boolean;
  value: Filters;
  hasLocation: boolean;
  onApply: (f: Filters) => void;
  onClose: () => void;
  onRequestLocation: () => void;
}) {
  const t = useTheme();
  const regions = useRegions();
  const [draft, setDraft] = useState<Filters>(value);
  React.useEffect(() => setDraft(value), [value, visible]);
  const sorts: { k: SortKey; label: string }[] = [
    { k: 'rating', label: 'Top rated' },
    { k: 'name', label: 'Name A-Z' },
    { k: 'newest', label: 'Newest' },
    { k: 'relevance', label: 'Best match' },
  ];
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: t.colors.overlay }}>
        <View
          style={[
            {
              maxHeight: '86%',
              backgroundColor: t.colors.surface,
              borderTopLeftRadius: t.radius.xl,
              borderTopRightRadius: t.radius.xl,
              padding: t.spacing.xl,
              paddingTop: t.spacing.md,
              gap: t.spacing.lg,
            },
            t.mode === 'light' ? t.elevation.sheet : null,
          ]}
        >
          <View
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: t.colors.border,
              alignSelf: 'center',
            }}
          />
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Text variant="heading" accessibilityRole="header">
              Filters and sort
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              onPress={onClose}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: t.colors.surfaceRaised,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="close" size={20} color="text" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: t.spacing.xl, paddingBottom: t.spacing.sm }}>
            <View style={{ gap: t.spacing.sm }}>
              <Text variant="overline" color="textMuted">
                Region
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
                <Chip
                  label="All"
                  selected={!draft.region}
                  onPress={() => setDraft({ ...draft, region: undefined })}
                />
                {(regions.data ?? []).map((r) => (
                  <Chip
                    key={r}
                    label={r}
                    selected={draft.region === r}
                    onPress={() => setDraft({ ...draft, region: r })}
                  />
                ))}
              </View>
            </View>
            <View style={{ gap: t.spacing.sm }}>
              <Text variant="overline" color="textMuted">
                Minimum rating
              </Text>
              <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
                {[undefined, 3, 4].map((m) => (
                  <Chip
                    key={String(m)}
                    label={m ? `${m}+ stars` : 'Any'}
                    icon={m ? 'star' : undefined}
                    selected={draft.minRating === m}
                    onPress={() => setDraft({ ...draft, minRating: m })}
                  />
                ))}
              </View>
            </View>
            <View style={{ gap: t.spacing.sm }}>
              <Text variant="overline" color="textMuted">
                Sort by
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
                {sorts.map((s) => (
                  <Chip
                    key={s.k}
                    label={s.label}
                    selected={draft.sort === s.k}
                    onPress={() => setDraft({ ...draft, sort: s.k })}
                  />
                ))}
                {hasLocation ? (
                  <Chip
                    label="Nearest"
                    icon="navigate"
                    selected={draft.sort === 'distance'}
                    onPress={() => setDraft({ ...draft, sort: 'distance' })}
                  />
                ) : (
                  <Chip
                    label="Nearest (use my location)"
                    icon="navigate-outline"
                    onPress={() => {
                      onClose();
                      onRequestLocation();
                    }}
                  />
                )}
              </View>
            </View>
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: t.spacing.md }}>
            <View style={{ flex: 1 }}>
              <Button label="Reset" variant="secondary" onPress={() => onApply(DEFAULT_FILTERS)} />
            </View>
            <View style={{ flex: 2 }}>
              <Button label="Show results" onPress={() => onApply(draft)} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
