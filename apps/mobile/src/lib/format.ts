export function formatEtb(n: number | null | undefined): string {
  if (n == null) return '';
  return `ETB ${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}
export function formatPriceRange(from: number | null, to: number | null): string {
  if (from == null && to == null) return 'Ask the provider';
  if (to == null || to === from) return `${formatEtb(from)} (indicative)`;
  return `${formatEtb(from)} – ${formatEtb(to)} (indicative)`;
}
export function formatRating(n: number): string {
  return n > 0 ? n.toFixed(1) : 'New';
}
export function formatDistance(km: number | undefined): string {
  if (km == null) return '';
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}
export const SERVICE_TYPE_LABEL = { HOTEL: 'Hotel', TOUR_GUIDE: 'Tour guide', TOUR_PACKAGE: 'Tour package' } as const;
export const TRIP_STATUS_LABEL = { PLANNED: 'Planned', IN_PROGRESS: 'In progress', COMPLETED: 'Completed', CANCELLED: 'Cancelled' } as const;
