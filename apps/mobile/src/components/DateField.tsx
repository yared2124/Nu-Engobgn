import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';
import { formatDate, fromIso, fromTime, toIso, toTime } from '../lib/dates';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';

export interface DateFieldProps {
  label: string;
  value: string | null; // YYYY-MM-DD or HH:mm
  onChange: (v: string | null) => void;
  mode?: 'date' | 'time';
  min?: string;
  max?: string;
  error?: string;
  placeholder?: string;
  clearable?: boolean;
}

export function DateField({
  label,
  value,
  onChange,
  mode = 'date',
  min,
  max,
  error,
  placeholder,
  clearable,
}: DateFieldProps) {
  const t = useTheme();
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(new Date());
  const current = value ? (mode === 'date' ? fromIso(value) : fromTime(value)) : new Date();
  const text = value
    ? mode === 'date'
      ? formatDate(value)
      : value
    : (placeholder ?? (mode === 'date' ? 'Select a date' : 'Select a time'));
  const commit = (d: Date) => onChange(mode === 'date' ? toIso(d) : toTime(d));
  const open = () => {
    const bounds = {
      minimumDate: min ? fromIso(min) : undefined,
      maximumDate: max ? fromIso(max) : undefined,
    };
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode,
        is24Hour: true,
        ...(mode === 'date' ? bounds : {}),
        onChange: (e: DateTimePickerEvent, d?: Date) => e.type === 'set' && d && commit(d),
      });
    } else {
      setDraft(current);
      setIosOpen(true);
    }
  };
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="label">{label}</Text>
      <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${text}`}
          onPress={open}
          style={{
            flex: 1,
            minHeight: t.touchTarget.min,
            flexDirection: 'row',
            alignItems: 'center',
            gap: t.spacing.sm,
            paddingHorizontal: t.spacing.lg,
            borderRadius: t.radius.md,
            borderWidth: error ? 2 : 1,
            borderColor: error ? t.colors.danger : t.colors.border,
            backgroundColor: t.colors.surface,
          }}
        >
          <Icon
            name={mode === 'date' ? 'calendar-outline' : 'time-outline'}
            size={20}
            color="primary"
          />
          <Text color={value ? 'text' : 'textMuted'}>{text}</Text>
        </Pressable>
        {clearable && value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label}`}
            onPress={() => onChange(null)}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="close-circle" size={24} color="textMuted" />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" color="dangerText" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={iosOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setIosOpen(false)}
        >
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: t.colors.overlay }}>
            <View
              style={{
                backgroundColor: t.colors.surface,
                padding: t.spacing.lg,
                gap: t.spacing.md,
                borderTopLeftRadius: t.radius.lg,
                borderTopRightRadius: t.radius.lg,
              }}
            >
              <DateTimePicker
                value={draft}
                mode={mode}
                display="spinner"
                is24Hour
                minimumDate={mode === 'date' && min ? fromIso(min) : undefined}
                maximumDate={mode === 'date' && max ? fromIso(max) : undefined}
                onChange={(_e, d) => d && setDraft(d)}
              />
              <Button
                label="Done"
                onPress={() => {
                  commit(draft);
                  setIosOpen(false);
                }}
              />
              <Button label="Cancel" variant="ghost" onPress={() => setIosOpen(false)} />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
