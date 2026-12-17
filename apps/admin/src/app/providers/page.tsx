'use client';

import React, { useMemo, useState } from 'react';
import { BadgeCheck, Building2, Check, Plus, Search, ShieldAlert, X } from 'lucide-react';
import type { ServiceType } from '@nu/shared';
import { Modal } from '@/components/Modal';
import { ContentStatusBadge, Pill } from '@/components/StatusBadge';
import { formatEtb } from '@/data/adminLogic';
import { useAdminStore } from '@/data/adminStore';
import type { AdminProvider } from '@/types/admin';

const TYPE_TABS: { key: 'ALL' | ServiceType; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'HOTEL', label: 'Hotels' },
  { key: 'TOUR_GUIDE', label: 'Tour Guides' },
  { key: 'TOUR_PACKAGE', label: 'Tour Packages' },
];

export default function ProvidersPage() {
  const { state, toggleProviderVerified, saveProvider } = useAdminStore();
  const [typeTab, setTypeTab] = useState<'ALL' | ServiceType>('ALL');
  const [query, setQuery] = useState('');
  const [inspecting, setInspecting] = useState<AdminProvider | null>(null);
  const [editing, setEditing] = useState<AdminProvider | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.providers.filter((p) => {
      if (
        typeTab !== 'ALL' &&
        p.primaryType !== typeTab &&
        !p.services.some((s) => s.type === typeTab)
      ) {
        return false;
      }
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.region.toLowerCase().includes(q) &&
        !(p.phone ?? '').includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.providers, typeTab, query]);

  const openNewProvider = () => {
    setEditing({
      id: `prov-${Date.now()}`,
      name: '',
      description: '',
      phone: '+251911000000',
      email: '',
      website: null,
      region: 'Amhara',
      address: '',
      isVerified: false,
      verifiedAt: null,
      status: 'DRAFT',
      primaryType: 'HOTEL',
      services: [],
    });
  };

  const handleSaveProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    saveProvider(editing);
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={openNewProvider}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Provider
        </button>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1 shadow-card">
          {TYPE_TABS.map((t) => {
            const active = typeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTypeTab(t.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-muted hover:bg-subtle hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-hint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search provider, region, phone..."
            className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Providers Table */}
      <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-subtle/45 text-[11px] font-semibold uppercase tracking-[0.06em] text-hint">
                <th className="px-4 py-3.5 text-left">Provider Name</th>
                <th className="px-4 py-3.5 text-center">Verified</th>
                <th className="px-4 py-3.5 text-center">Type</th>
                <th className="px-4 py-3.5 text-left">Contact</th>
                <th className="px-4 py-3.5 text-center">Services</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((p) => {
                const activeCount = p.services.filter((s) => s.status === 'PUBLISHED').length;
                const typeLabel =
                  p.primaryType === 'HOTEL'
                    ? 'Hotel'
                    : p.primaryType === 'TOUR_GUIDE'
                      ? 'Tour Guide'
                      : 'Tour Package';
                return (
                  <tr key={p.id} className="transition-colors hover:bg-subtle/45">
                    <td className="px-4 py-3.5 align-middle">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-subtle text-ink">
                          <Building2 className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-ink">{p.name}</div>
                          <div className="mt-0.5 text-[11px] text-muted">{p.region}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => toggleProviderVerified(p.id)}
                        title="Toggle provider verification"
                        className="inline-flex items-center"
                      >
                        {p.isVerified ? (
                          <Pill variant="green">
                            <BadgeCheck className="h-3.5 w-3.5" />
                            Verified
                          </Pill>
                        ) : (
                          <Pill variant="amber">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Unverified
                          </Pill>
                        )}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center align-middle font-medium text-ink">
                      {typeLabel}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 align-middle font-mono tabular-nums text-muted">
                      {p.phone ?? '—'}
                    </td>
                    <td className="px-4 py-3.5 text-center align-middle font-semibold tabular-nums text-ink">
                      {activeCount}
                    </td>
                    <td className="px-4 py-3.5 text-center align-middle">
                      <ContentStatusBadge status={p.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setInspecting(p)}
                          className="rounded-full border border-line bg-surface px-3 py-1 font-semibold text-ink transition hover:border-brand-300 hover:bg-subtle"
                        >
                          Services ({p.services.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(p)}
                          className="rounded-full border border-line bg-surface px-3 py-1 font-semibold text-ink transition hover:bg-subtle"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage Services Modal */}
      <Modal
        open={Boolean(inspecting)}
        title={inspecting ? `${inspecting.name} • Services` : ''}
        subtitle={inspecting ? `${inspecting.region} • ${inspecting.phone ?? 'No phone'}` : ''}
        onClose={() => setInspecting(null)}
        maxWidth="max-w-2xl"
      >
        {inspecting && (
          <div className="space-y-3 text-xs">
            {inspecting.services.length === 0 ? (
              <p className="py-6 text-center text-muted">
                No services listed under this provider yet.
              </p>
            ) : (
              inspecting.services.map((svc) => (
                <div key={svc.id} className="rounded-xl border border-line bg-canvas p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-ink">{svc.name}</span>
                        <Pill variant="navy">{svc.type}</Pill>
                      </div>
                      <p className="mt-1 text-muted">{svc.description}</p>
                    </div>
                    <ContentStatusBadge status={svc.status} />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 sm:grid-cols-3">
                    <div>
                      <span className="text-muted">Indicative Price:</span>{' '}
                      <span className="font-semibold text-ink">
                        {formatEtb(svc.priceFromEtb)}
                        {svc.priceToEtb ? ` – ${formatEtb(svc.priceToEtb)}` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted">Max Guests:</span>{' '}
                      <span className="font-semibold text-ink">{svc.maxGuests}</span>
                    </div>
                    {svc.details.kind === 'HOTEL' && (
                      <div>
                        <span className="text-muted">Check-in / Out:</span>{' '}
                        <span className="font-semibold text-ink">
                          {svc.details.checkInTime} / {svc.details.checkOutTime}
                        </span>
                      </div>
                    )}
                    {svc.details.kind === 'TOUR_GUIDE' && (
                      <div>
                        <span className="text-muted">License:</span>{' '}
                        <span className="font-mono font-semibold text-ink">
                          {svc.details.licenseNo ?? 'Pending'}
                        </span>
                      </div>
                    )}
                    {svc.details.kind === 'TOUR_PACKAGE' && (
                      <div>
                        <span className="text-muted">Duration:</span>{' '}
                        <span className="font-semibold text-ink">
                          {svc.details.durationDays} days
                        </span>
                      </div>
                    )}
                  </div>

                  {/* What's Included / Service Details */}
                  {svc.details.kind === 'TOUR_PACKAGE' && (
                    <div className="mt-3 grid grid-cols-1 gap-3 border-t border-line pt-3 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                          Included
                        </div>
                        <ul className="space-y-1">
                          {svc.details.inclusions.map((item) => (
                            <li key={item} className="flex items-start gap-1.5 text-ink">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                          Not Included
                        </div>
                        <ul className="space-y-1">
                          {svc.details.exclusions.map((item) => (
                            <li key={item} className="flex items-start gap-1.5 text-muted">
                              <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger-700" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                  {svc.details.kind === 'HOTEL' && svc.details.amenities.length > 0 && (
                    <div className="mt-3 border-t border-line pt-3">
                      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                        Included Amenities
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {svc.details.amenities.map((amenity) => (
                          <span
                            key={amenity}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink"
                          >
                            <Check className="h-3 w-3 text-brand-500" />
                            {amenity}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {svc.details.kind === 'TOUR_GUIDE' &&
                    (svc.details.languages.length > 0 || svc.details.specialties.length > 0) && (
                      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-[11px]">
                        {svc.details.languages.length > 0 && (
                          <div>
                            <span className="font-semibold text-muted">Languages: </span>
                            <span className="text-ink">{svc.details.languages.join(', ')}</span>
                          </div>
                        )}
                        {svc.details.specialties.length > 0 && (
                          <div>
                            <span className="font-semibold text-muted">Specialties: </span>
                            <span className="text-ink">{svc.details.specialties.join(', ')}</span>
                          </div>
                        )}
                      </div>
                    )}
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      {/* Add / Edit Provider Modal */}
      <Modal
        open={Boolean(editing)}
        title={editing?.email ? `Edit • ${editing.name}` : 'Add Provider'}
        subtitle="Verified providers receive a trust badge across mobile listings."
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSaveProvider} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-ink">Provider Name *</label>
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-ink">Region *</label>
                <input
                  required
                  value={editing.region}
                  onChange={(e) => setEditing({ ...editing, region: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-ink">Primary Type</label>
                <select
                  value={editing.primaryType}
                  onChange={(e) =>
                    setEditing({ ...editing, primaryType: e.target.value as ServiceType })
                  }
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                >
                  <option value="HOTEL">HOTEL</option>
                  <option value="TOUR_GUIDE">TOUR_GUIDE</option>
                  <option value="TOUR_PACKAGE">TOUR_PACKAGE</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-ink">Phone (+251 E.164)</label>
                <input
                  value={editing.phone ?? ''}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value || null })}
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-ink">Email</label>
                <input
                  type="email"
                  value={editing.email ?? ''}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value || null })}
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="font-semibold text-ink">Address</label>
              <input
                value={editing.address ?? ''}
                onChange={(e) => setEditing({ ...editing, address: e.target.value || null })}
                placeholder="Street, town, or pickup landmark"
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-line px-4 py-2 font-semibold text-muted hover:bg-subtle"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-700"
              >
                Save Provider
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
