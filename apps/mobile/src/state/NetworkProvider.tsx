import NetInfo from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isSimulatedOffline, subscribeSimulatedOffline } from '../api/devControls';

interface NetworkState {
  isOnline: boolean;
  isWifi: boolean;
}
const Ctx = createContext<NetworkState>({ isOnline: true, isWifi: true });

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [device, setDevice] = useState({ connected: true, wifi: true });
  const [simulated, setSimulated] = useState(isSimulatedOffline());

  useEffect(() => {
    const unsub = NetInfo.addEventListener((s) =>
      setDevice({
        connected: s.isConnected !== false && s.isInternetReachable !== false,
        wifi: s.type === 'wifi',
      }),
    );
    const unsubSim = subscribeSimulatedOffline(setSimulated);
    return () => {
      unsub();
      unsubSim();
    };
  }, []);

  const value = useMemo(
    () => ({ isOnline: device.connected && !simulated, isWifi: device.wifi }),
    [device, simulated],
  );
  useEffect(() => onlineManager.setOnline(value.isOnline), [value.isOnline]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useNetwork = () => useContext(Ctx);
export const useIsOnline = () => useContext(Ctx).isOnline;
