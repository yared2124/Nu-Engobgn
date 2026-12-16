'use client';

import React, { useMemo, useState } from 'react';
import { Download, Eye, Lock, Search } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { Pill } from '@/components/StatusBadge';
import { toCsv } from '@/data/adminLogic';
import { useAdminStore } from '@/data/adminStore';
import type { AdminAuditLog } from '@/types/admin';

export default function AuditLogPage() {
  const { state } = useAdminStore();
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [inspecting, setInspecting] = useState<AdminAuditLog | null>(null);

  const entityTypes = useMemo(
    () => Array.from(new Set(state.auditLogs.map((a) => a.entityType))).sort(),
    [state.auditLogs],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.auditLogs.filter((log) => {
      if (entityFilter !== 'ALL' && log.entityType !== entityFilter) return false;
      if (
        q &&
        !log.action.toLowerCase().includes(q) &&
        !log.actorName.toLowerCase().includes(q) &&
        !log.entityId.toLowerCase().includes(q) &&
        !JSON.stringify(log.summary).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.auditLogs, entityFilter, query]);

  const handleExportCsv = () => {
    const csv = toCsv(
      ['Timestamp', 'Actor', 'Email', 'Action', 'Entity Type', 'Entity ID', 'Summary', 'IP'],
      filtered.map((a) => [
        a.createdAt,
        a.actorName,
        a.actorEmail,
        a.action,
        a.entityType,
        a.entityId,
        JSON.stringify(a.summary),
        a.ip,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nu-engobgn-audit-log.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-sm text-muted">
            Every administrative mutation writes an append-only audit record (FR-ADM-08).
          </p>
          <Pill variant="navy">
            <Lock className="h-3 w-3" />
            Immutable
          </Pill>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition hover:bg-subtle"
        >
          <Download className="h-3.5 w-3.5 text-muted" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-[20px] border border-line bg-surface p-4 shadow-card sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-hint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search actor, action, entity ID, JSON summary..."
            className="w-full rounded-lg border border-line bg-canvas py-2 pl-9 pr-3 text-xs text-ink focus:border-brand-500 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by entity type"
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-brand-500 focus:outline-none"
        >
          <option value="ALL">All Entity Types</option>
          {entityTypes.map((et) => (
            <option key={et} value={et}>
              {et}
            </option>
          ))}
        </select>
      </div>

      {/* Audit Table */}
      <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-subtle/45 text-[11px] font-semibold uppercase tracking-[0.06em] text-hint">
                <th className="px-4 py-3.5 text-left">Timestamp</th>
                <th className="px-4 py-3.5 text-left">Actor</th>
                <th className="px-4 py-3.5 text-center">Action</th>
                <th className="px-4 py-3.5 text-left">Entity ID</th>
                <th className="px-4 py-3.5 text-left">Summary</th>
                <th className="px-4 py-3.5 text-center">IP Address</th>
                <th className="px-4 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((a) => (
                <tr key={a.id} className="transition-colors hover:bg-subtle/45">
                  <td className="whitespace-nowrap px-4 py-3.5 align-middle font-mono text-[11px] tabular-nums text-muted">
                    {new Date(a.createdAt).toLocaleString()}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                    <div className="font-semibold text-ink">{a.actorName}</div>
                    <div className="mt-0.5 text-[11px] text-muted">{a.actorEmail}</div>
                  </td>
                  <td className="px-4 py-3.5 text-center align-middle">
                    <Pill
                      variant={
                        a.action.includes('REJECTED') || a.action.includes('SUSPENDED')
                          ? 'red'
                          : a.action.includes('CONFIRMED') || a.action.includes('PUBLISHED')
                            ? 'green'
                            : 'navy'
                      }
                    >
                      {a.action}
                    </Pill>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 align-middle font-mono text-ink">
                    <span className="text-muted">{a.entityType}:</span> {a.entityId}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3.5 align-middle font-mono text-[11px] text-muted">
                    {JSON.stringify(a.summary)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-center align-middle font-mono tabular-nums text-muted">
                    {a.ip}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                    <button
                      type="button"
                      onClick={() => setInspecting(a)}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink transition hover:bg-subtle"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* JSON Payload Modal */}
      <Modal
        open={Boolean(inspecting)}
        title={inspecting ? inspecting.action : ''}
        subtitle={inspecting ? `${inspecting.actorName} • ${inspecting.ip}` : ''}
        onClose={() => setInspecting(null)}
      >
        {inspecting && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-line bg-canvas p-3">
              <div>
                <span className="text-muted">Entity:</span>{' '}
                <span className="font-mono font-semibold text-ink">
                  {inspecting.entityType}:{inspecting.entityId}
                </span>
              </div>
              <div>
                <span className="text-muted">Timestamp:</span>{' '}
                <span className="font-mono text-ink">{inspecting.createdAt}</span>
              </div>
            </div>
            <div>
              <div className="mb-1 font-semibold text-ink">Summary Payload</div>
              <pre className="overflow-x-auto rounded-lg border border-line bg-navy-900 p-3 font-mono text-[11px] text-navy-50">
                {JSON.stringify(inspecting.summary, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

