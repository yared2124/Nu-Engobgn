/** Development switches (mock mode): simulate being offline to test offline states without leaving Wi-Fi. */
let offline = false;
const listeners = new Set<(v: boolean) => void>();
export const isSimulatedOffline = () => offline;
export function setSimulatedOffline(v: boolean) {
  offline = v;
  listeners.forEach((l) => l(v));
}
export function subscribeSimulatedOffline(l: (v: boolean) => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
