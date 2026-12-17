import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { ThemeProvider } from '../theme';
import { Button } from './Button';
import { StateView } from './StateView';
import { StatusBadge } from './StatusBadge';
import { Stepper } from './Stepper';

// Icon fonts are not loadable in the Jest environment; icons are decorative (accessible={false}).
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

const wrap = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('design system components', () => {
  it('words a pending booking as pending review, never as confirmed (FR-BKG-03)', async () => {
    await wrap(<StatusBadge status="PENDING" />);
    expect(screen.getByText('Pending review')).toBeTruthy();
    expect(screen.queryByText(/confirmed|booked/i)).toBeNull();
  });

  it('blocks double submits while a button is loading (UX-01)', async () => {
    const onPress = jest.fn();
    await wrap(<Button label="Send booking request" loading onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Send booking request' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('presses an enabled button once', async () => {
    const onPress = jest.fn();
    await wrap(<Button label="Save" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows distinct offline and empty states (SRS 12.3)', async () => {
    const { rerender } = await wrap(<StateView kind="offline" />);
    expect(screen.getByText('You are offline')).toBeTruthy();
    await rerender(
      <ThemeProvider>
        <StateView kind="empty" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Nothing here yet')).toBeTruthy();
    expect(screen.queryByText('You are offline')).toBeNull();
  });

  it('keeps the guest stepper inside its limits', async () => {
    const onChange = jest.fn();
    await wrap(<Stepper label="Guests" value={2} min={1} max={2} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Guests' }));
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Decrease Guests' }));
    expect(onChange).toHaveBeenCalledWith(1);
  });
});
