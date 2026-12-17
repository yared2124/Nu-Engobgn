import React, { useState } from 'react';
import { Alert, Share } from 'react-native';
import { errorMessage } from '../../src/api/client';
import { api } from '../../src/api/endpoints';
import { Banner, Button, Card, Screen, Text } from '../../src/components';
import { useAuth } from '../../src/state/AuthProvider';

/** PLACEHOLDER legal text. Replace with the Privacy Policy and Terms reviewed by legal counsel before launch (PRV-01, PRV-03). */
const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'What we collect',
    body: 'Your name, email and optional phone number; your saved places, trips, reviews and booking requests; and, only if you allow it, your device location and a push notification token. Location is used on your phone to sort by distance and is not stored on our servers.',
  },
  {
    title: 'How we use it',
    body: 'To run your account, show your plans, process booking requests and send notifications about them. Booking contact details are shared with a provider only when our team processes your request.',
  },
  {
    title: 'Keeping and deleting data',
    body: 'You can export your data and delete your account in the app. Personal data is removed within 30 days. Booking records are kept in anonymised form so history stays accurate.',
  },
  {
    title: 'Bookings',
    body: 'A booking in Nu Engobgn is a request. It is not confirmed until our team confirms it, and no payment is taken in the app.',
  },
  {
    title: 'Travel information',
    body: 'Nu Engobgn provides general information only and is not official government travel advice. Opening hours, fees and conditions change. Check current advice and local conditions before you travel.',
  },
  {
    title: 'Contact',
    body: 'Questions or data requests: support@nuengobgn.example (placeholder).',
  },
];

export default function Privacy() {
  const { status } = useAuth();
  const [busy, setBusy] = useState(false);
  async function exportData() {
    setBusy(true);
    try {
      const data = await api.users.export();
      await Share.share({ title: 'My Nu Engobgn data', message: JSON.stringify(data, null, 2) });
    } catch (e) {
      Alert.alert('Could not export', errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Banner
        kind="warning"
        title="Draft text"
        message="This is placeholder copy. It must be replaced with the final Privacy Policy and Terms before release."
      />
      {SECTIONS.map((s) => (
        <Card key={s.title} style={{ gap: 4 }}>
          <Text variant="subheading" accessibilityRole="header">
            {s.title}
          </Text>
          <Text color="textMuted">{s.body}</Text>
        </Card>
      ))}
      {status === 'authed' ? (
        <Button
          label="Export my data"
          variant="secondary"
          loading={busy}
          onPress={() => void exportData()}
        />
      ) : null}
    </Screen>
  );
}
