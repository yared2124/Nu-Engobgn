import React, { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { Button, Chip, Text } from '../../components';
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
export function FilterSheet({ visible, value, hasLocation, onApply, onClose, onRequestLocation }: {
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
    { k: 'rating', label: 'Top rated' }, { k: 'name', label: 'Name A-Z' }, { k: 'newest', label: 'Newest' }, { k: 'relevance', label: 'Best match' },
  ];
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: t.colors.overlay }}>
        <View style={{ maxHeight: '85%', backgroundColor: t.colors.surface, borderTopLeftRadius: t.radius.lg, borderTopRightRadius: t.radius.lg, padding: t.spacing.lg, gap: t.spacing.lg }}>
          <Text variant="heading" accessibilityRole="header">Filters and sort</Text>
          <ScrollView contentContainerStyle={{ gap: t.spacing.lg }}>
            <View style={{ gap: t.spacing.sm }}>
              <Text variant="label">Region</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
                <Chip label="All" selected={!draft.region} onPress={() => setDraft({ ...draft, region: undefined })} />
                {(regions.data ?? []).map((r) => <Chip key={r} label={r} selected={draft.region === r} onPress={() => setDraft({ ...draft, region: r })} />)}
              </View>
            </View>
            <View style={{ gap: t.spacing.sm }}>
              <Text variant="label">Minimum rating</Text>
              <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
                {[undefined, 3, 4].map((m) => <Chip key={String(m)} label={m ? `${m}+ stars` : 'Any'} selected={draft.minRating === m} onPress={() => setDraft({ ...draft, minRating: m })} />)}
              </View>
            </View>
            <View style={{ gap: t.spacing.sm }}>
              <Text variant="label">Sort by</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
                {sorts.map((s) => <Chip key={s.k} label={s.label} selected={draft.sort === s.k} onPress={() => setDraft({ ...draft, sort: s.k })} />)}
                {hasLocation
                  ? <Chip label="Nearest" icon="navigate" selected={draft.sort === 'distance'} onPress={() => setDraft({ ...draft, sort: 'distance' })} />
                  : <Chip label="Nearest (use my location)" icon="navigate-outline" onPress={() => { onClose(); onRequestLocation(); }} />}
              </View>
            </View>
          </ScrollView>
          <Button label="Show results" onPress={() => onApply(draft)} />
          <Button label="Reset" variant="ghost" onPress={() => onApply(DEFAULT_FILTERS)} />
        </View>
      </View>
    </Modal>
  );
}
