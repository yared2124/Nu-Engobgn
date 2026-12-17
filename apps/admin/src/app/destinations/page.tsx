'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CircleAlert,
  Download,
  Edit3,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ContentStatus } from '@nu/shared';
import { Modal } from '@/components/Modal';
import { ContentStatusBadge } from '@/components/StatusBadge';
import { evaluatePublishChecklist, toCsv } from '@/data/adminLogic';
import { useAdminStore } from '@/data/adminStore';
import type { AdminDestination } from '@/types/admin';

const STATUS_OPTIONS: ('ALL' | ContentStatus)[] = [
  'ALL',
  'PUBLISHED',
  'IN_REVIEW',
  'DRAFT',
  'UNPUBLISHED',
  'ARCHIVED',
];

export default function DestinationsPage() {
  const { state, saveDestination, setDestinationStatus, verifyDestinationToday, uploadImage } =
    useAdminStore();
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ContentStatus>('ALL');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(state.destinations[0]?.id ?? null);
  const [editing, setEditing] = useState<AdminDestination | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const regions = useMemo(
    () => Array.from(new Set(state.destinations.map((d) => d.region))).sort(),
    [state.destinations],
  );
  const categories = useMemo(
    () => Array.from(new Set(state.destinations.flatMap((d) => d.categories))).sort(),
    [state.destinations],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.destinations.filter((d) => {
      if (regionFilter !== 'ALL' && d.region !== regionFilter) return false;
      if (categoryFilter !== 'ALL' && !d.categories.includes(categoryFilter)) return false;
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !d.region.toLowerCase().includes(q) &&
        !(d.city ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.destinations, regionFilter, categoryFilter, statusFilter, query]);

  const selected = useMemo(
    () => state.destinations.find((d) => d.id === selectedId) ?? filtered[0] ?? null,
    [state.destinations, selectedId, filtered],
  );

  const checklist = useMemo(
    () => (selected ? evaluatePublishChecklist(selected) : null),
    [selected],
  );

  const handleExportCsv = () => {
    const csv = toCsv(
      ['ID', 'Name', 'Region', 'City', 'Status', 'Avg Rating', 'Reviews', 'Last Verified'],
      filtered.map((d) => [
        d.slug,
        d.name,
        d.region,
        d.city ?? '',
        d.status,
        d.avgRating,
        d.reviewCount,
        d.lastVerifiedAt ?? '',
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nu-engobgn-destinations.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const openNewModal = () => {
    const nowIso = new Date().toISOString();
    setEditing({
      id: `dest-${Date.now()}`,
      slug: '',
      name: '',
      summary: '',
      description: '',
      region: 'Amhara',
      city: '',
      latitude: null,
      longitude: null,
      status: 'DRAFT',
      categories: ['Historical'],
      images: [],
      bestSeason: 'October to March',
      entryFeeNote: '',
      openingHoursNote: '',
      accessibilityNote: '',
      advisoryNote: '',
      elevationMeters: null,
      climateNote: null,
      etiquetteNote: null,
      recommendedDuration: null,
      lastVerifiedAt: null,
      avgRating: 0,
      reviewCount: 0,
      publishedAt: null,
      updatedAt: nowIso,
    });
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const slug =
      editing.slug.trim() ||
      editing.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    saveDestination({ ...editing, slug });
    setSelectedId(editing.id);
    setEditing(null);
  };

  const handleStatusChange = (id: string, status: ContentStatus) => {
    setErrorMsg(null);
    try {
      setDestinationStatus(id, status);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update destination status.');
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !editing) return;
    setUploadError(null);
    setUploading(true);
    try {
      const uploaded: AdminDestination['images'] = [];
      for (const file of Array.from(files)) {
        const res = await uploadImage(file);
        uploaded.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: res.url,
          caption: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
          isCover: editing.images.length === 0 && uploaded.length === 0,
        });
      }
      setEditing((prev) => (prev ? { ...prev, images: [...prev.images, ...uploaded] } : prev));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition hover:bg-subtle"
        >
          <Download className="h-3.5 w-3.5 text-muted" />
          Export CSV
        </button>
        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Destination
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-center justify-between rounded-lg border border-danger-400/40 bg-danger-50 px-4 py-2.5 text-xs font-medium text-danger-700">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-[20px] border border-line bg-surface p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-hint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search destination or city..."
            className="w-full rounded-lg border border-line bg-canvas py-2 pl-9 pr-3 text-xs text-ink focus:border-brand-500 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by region"
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-brand-500 focus:outline-none"
        >
          <option value="ALL">All Regions</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-brand-500 focus:outline-none"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ContentStatus)}
          className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-brand-500 focus:outline-none"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s === 'ALL' ? 'All Statuses' : s}
            </option>
          ))}
        </select>
      </div>

      {/* Table + Publish Checklist Drawer */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-card xl:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-subtle/45 text-[11px] font-semibold uppercase tracking-[0.06em] text-hint">
                  <th className="px-4 py-3.5 text-left">Destination</th>
                  <th className="px-4 py-3.5 text-left">Region</th>
                  <th className="px-4 py-3.5 text-left">Category</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-4 py-3.5 text-center">Verified</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">
                      No destinations match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((d) => {
                    const isSelected = selected?.id === d.id;
                    return (
                      <tr
                        key={d.id}
                        onClick={() => setSelectedId(d.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-brand-50/60' : 'hover:bg-subtle/45'
                        }`}
                      >
                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                d.images[0]?.url ?? 'https://picsum.photos/seed/placeholder/120/90'
                              }
                              alt={d.name}
                              className="h-10 w-14 shrink-0 rounded-lg border border-line object-cover"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-ink">{d.name}</div>
                              <div className="mt-0.5 text-[11px] tabular-nums text-muted">
                                {d.city ?? d.region} • ★ {d.avgRating.toFixed(1)} ({d.reviewCount})
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 align-middle font-medium text-ink">
                          {d.region}
                        </td>
                        <td className="px-4 py-3.5 align-middle text-muted">
                          {d.categories.join(', ')}
                        </td>
                        <td className="px-4 py-3.5 text-center align-middle">
                          <ContentStatusBadge status={d.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-center align-middle font-mono text-[11px] tabular-nums text-muted">
                          {d.lastVerifiedAt ? (
                            d.lastVerifiedAt
                          ) : (
                            <span className="font-sans font-medium text-accent-700">
                              Unverified
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditing(d);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink transition hover:bg-subtle"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Publish Checklist Side Panel */}
        <aside className="rounded-[20px] border border-line bg-surface p-5 shadow-card xl:col-span-4">
          {selected && checklist ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Publish Checklist
                  </div>
                  <h2 className="mt-0.5 text-sm font-bold text-ink">{selected.name}</h2>
                </div>
                <ContentStatusBadge status={selected.status} />
              </div>

              {/* Know Before You Go summary */}
              <div className="rounded-xl border border-line bg-canvas p-3">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Know Before You Go
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-[10px] text-hint">Elevation</div>
                    <div className="font-semibold tabular-nums text-ink">
                      {typeof selected.elevationMeters === 'number'
                        ? selected.elevationMeters < 0
                          ? `${Math.abs(selected.elevationMeters).toLocaleString()} m below sea level`
                          : `${selected.elevationMeters.toLocaleString()} m`
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-hint">Ideal Stay</div>
                    <div className="font-semibold text-ink">
                      {selected.recommendedDuration || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-hint">Best Season</div>
                    <div className="truncate font-medium text-ink">
                      {selected.bestSeason || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-hint">Etiquette Tip</div>
                    <div className="font-medium text-ink">
                      {selected.etiquetteNote ? 'Documented' : 'Missing'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {checklist.items.map((item) => (
                  <div
                    key={item.key}
                    className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5 text-xs ${
                      item.passed
                        ? 'border-brand-100 bg-brand-50/40'
                        : 'border-amberBrand-300/60 bg-amberBrand-50/50'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-ink">{item.label}</div>
                      <div className="text-[11px] text-muted">{item.detail}</div>
                    </div>
                    {item.passed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                    ) : (
                      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-accent-500" />
                    )}
                  </div>
                ))}
              </div>

              <div
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  checklist.ready
                    ? 'border-brand-100 bg-brand-50 text-brand-700'
                    : 'border-amberBrand-300/60 bg-amberBrand-50 text-amberBrand-800'
                }`}
              >
                {checklist.ready
                  ? 'Ready to Publish — all content quality gates satisfied.'
                  : 'Action Needed — complete missing checklist items before publishing.'}
              </div>

              <div className="flex flex-col gap-2 pt-1">
                {selected.status !== 'PUBLISHED' ? (
                  <button
                    type="button"
                    disabled={!checklist.ready}
                    onClick={() => handleStatusChange(selected.id, 'PUBLISHED')}
                    className="w-full rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Publish Destination
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(selected.id, 'UNPUBLISHED')}
                    className="w-full rounded-lg border border-accent-300 bg-accent-50 px-4 py-2 text-xs font-semibold text-accent-700 transition hover:bg-accent-50/80"
                  >
                    Unpublish Destination
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => verifyDestinationToday(selected.id)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink transition hover:bg-subtle"
                >
                  <ShieldCheck className="h-4 w-4 text-brand-500" />
                  Mark Verified Today
                </button>
              </div>
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-muted">
              Select a destination to inspect its publish checklist.
            </p>
          )}
        </aside>
      </div>

      {/* Add / Edit Destination Modal */}
      <Modal
        open={Boolean(editing)}
        title={editing?.slug ? `Edit • ${editing.name}` : 'Add Destination'}
        subtitle="Changes automatically log to the append-only Audit Log."
        onClose={() => setEditing(null)}
        maxWidth="max-w-2xl"
      >
        {editing && (
          <form onSubmit={handleSaveForm} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="font-semibold text-ink">Name *</label>
                <input
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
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
                <label className="font-semibold text-ink">City</label>
                <input
                  value={editing.city ?? ''}
                  onChange={(e) => setEditing({ ...editing, city: e.target.value || null })}
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-ink">Categories (comma-separated)</label>
                <input
                  value={editing.categories.join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      categories: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-ink">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={editing.latitude ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      latitude: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-ink">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={editing.longitude ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      longitude: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-ink">Summary *</label>
              <input
                required
                value={editing.summary}
                onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-semibold text-ink">Description</label>
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Full destination description shown in the mobile app..."
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="space-y-3 rounded-lg border border-line bg-canvas p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Know Before You Go (Travel Tips)
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="font-semibold text-ink">Best Season</label>
                  <input
                    value={editing.bestSeason ?? ''}
                    onChange={(e) => setEditing({ ...editing, bestSeason: e.target.value || null })}
                    placeholder="e.g. October to March"
                    className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink">Recommended Stay</label>
                  <input
                    value={editing.recommendedDuration ?? ''}
                    onChange={(e) =>
                      setEditing({ ...editing, recommendedDuration: e.target.value || null })
                    }
                    placeholder="e.g. 2–3 days"
                    className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink">Elevation (m)</label>
                  <input
                    type="number"
                    step={1}
                    min={-500}
                    max={6000}
                    value={editing.elevationMeters ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        elevationMeters:
                          e.target.value === '' ? null : Math.round(Number(e.target.value)),
                      })
                    }
                    placeholder="e.g. 2500 or -125"
                    className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-ink">Climate &amp; Packing Note</label>
                  <textarea
                    rows={2}
                    value={editing.climateNote ?? ''}
                    onChange={(e) =>
                      setEditing({ ...editing, climateNote: e.target.value || null })
                    }
                    placeholder="Day/night temperatures and what to pack..."
                    className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink">Cultural Etiquette Note</label>
                  <textarea
                    rows={2}
                    value={editing.etiquetteNote ?? ''}
                    onChange={(e) =>
                      setEditing({ ...editing, etiquetteNote: e.target.value || null })
                    }
                    placeholder="Dress code, photography rules, shoes off..."
                    className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-ink">Accessibility Note</label>
                <input
                  value={editing.accessibilityNote ?? ''}
                  onChange={(e) =>
                    setEditing({ ...editing, accessibilityNote: e.target.value || null })
                  }
                  placeholder="Steps, terrain difficulty, vehicle access..."
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-ink">Opening Hours Note</label>
              <input
                value={editing.openingHoursNote ?? ''}
                onChange={(e) =>
                  setEditing({ ...editing, openingHoursNote: e.target.value || null })
                }
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-semibold text-ink">Entry Fee Note</label>
              <input
                value={editing.entryFeeNote ?? ''}
                onChange={(e) => setEditing({ ...editing, entryFeeNote: e.target.value || null })}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-semibold text-ink">Advisory Note</label>
              <textarea
                rows={2}
                value={editing.advisoryNote ?? ''}
                onChange={(e) => setEditing({ ...editing, advisoryNote: e.target.value || null })}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="space-y-2.5 rounded-lg border border-line bg-canvas p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-ink">
                  Photos ({editing.images.length} attached • minimum 2 to publish)
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-brand-500 px-3 py-1.5 font-semibold text-white transition hover:bg-brand-700">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={uploading}
                      onChange={(e) => {
                        void handleFileUpload(e.target.files);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        images: [
                          ...editing.images,
                          {
                            id: `img-${Date.now()}`,
                            url: `https://picsum.photos/seed/${editing.slug || 'ethiopia'}-${editing.images.length + 1}/1200/800`,
                            caption: `Gallery image ${editing.images.length + 1}`,
                            isCover: editing.images.length === 0,
                          },
                        ],
                      })
                    }
                    className="rounded-md border border-line bg-surface px-2.5 py-1.5 font-semibold text-brand-600 hover:bg-brand-50"
                  >
                    + Sample URL
                  </button>
                </div>
              </div>
              {uploadError && <p className="font-medium text-danger-700">{uploadError}</p>}
              {editing.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {editing.images.map((im) => (
                    <div
                      key={im.id}
                      className="relative overflow-hidden rounded-lg border border-line bg-surface"
                    >
                      <img src={im.url} alt={im.caption} className="h-20 w-full object-cover" />
                      <div className="flex items-center justify-between gap-1 px-2 py-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              images: editing.images.map((x) => ({
                                ...x,
                                isCover: x.id === im.id,
                              })),
                            })
                          }
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                            im.isCover ? 'text-brand-600' : 'text-muted hover:text-ink'
                          }`}
                        >
                          <Star className="h-3 w-3" />
                          {im.isCover ? 'Cover' : 'Set cover'}
                        </button>
                        <button
                          type="button"
                          aria-label="Remove image"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              images: editing.images.filter((x) => x.id !== im.id),
                            })
                          }
                          className="text-danger-700 hover:opacity-80"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
                Save Destination
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
