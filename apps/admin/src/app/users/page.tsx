'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Search, ShieldOff } from 'lucide-react';
import type { Role, UserStatus } from '@nu/shared';
import { Modal } from '@/components/Modal';
import { RoleBadge, UserStatusBadge } from '@/components/StatusBadge';
import { useAdminStore } from '@/data/adminStore';

const ROLES: Role[] = ['TOURIST', 'CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'];

export default function UsersPage() {
  const { state, currentAdmin, updateUserRole, updateUserStatus, inviteUser } = useAdminStore();
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | UserStatus>('ALL');
  const [query, setQuery] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('CONTENT_EDITOR');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.users, roleFilter, statusFilter, query]);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      inviteUser({ name: inviteName, email: inviteEmail, role: inviteRole });
      setInviteOpen(false);
      setInviteName('');
      setInviteEmail('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to invite user.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Manage RBAC role assignments and account status for travelers and staff.
        </p>
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setInviteOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Invite Staff User
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-[20px] border border-line bg-surface p-4 shadow-card sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-hint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search user name or email..."
            className="w-full rounded-lg border border-line bg-canvas py-2 pl-9 pr-3 text-xs text-ink focus:border-brand-500 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'ALL' | Role)}
          className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-brand-500 focus:outline-none"
        >
          <option value="ALL">All Roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | UserStatus)}
          className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-brand-500 focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="UNVERIFIED">UNVERIFIED</option>
          <option value="SUSPENDED">SUSPENDED</option>
          <option value="DELETED">DELETED</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-subtle/45 text-[11px] font-semibold uppercase tracking-[0.06em] text-hint">
                <th className="px-4 py-3.5 text-left">User</th>
                <th className="px-4 py-3.5 text-left">Email</th>
                <th className="px-4 py-3.5 text-left">Assigned Role</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((u) => {
                const isSelf = u.id === currentAdmin.id;
                return (
                  <tr key={u.id} className="transition-colors hover:bg-subtle/45">
                    <td className="px-4 py-3.5 align-middle">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[11px] font-semibold text-white">
                          {u.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-ink">
                            {u.name}{' '}
                            {isSelf && <span className="text-[11px] text-mint-700">(You)</span>}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] tabular-nums text-muted">
                            {u.phone ?? 'No phone'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 align-middle font-mono text-ink">
                      {u.email}
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <div className="flex items-center gap-2">
                        <RoleBadge role={u.role} />
                        {!isSelf && (
                          <select
                            aria-label={`Change role for ${u.name}`}
                            value={u.role}
                            onChange={(e) => updateUserRole(u.id, e.target.value as Role)}
                            className="rounded-lg border border-line bg-canvas px-2 py-1 text-[11px] text-ink focus:border-brand-500 focus:outline-none"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center align-middle">
                      <UserStatusBadge status={u.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() =>
                            updateUserStatus(
                              u.id,
                              u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED',
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                            u.status === 'SUSPENDED'
                              ? 'border-mint-100 bg-mint-50 text-mint-700 hover:bg-mint-100/70'
                              : 'border-danger-400/40 bg-danger-50 text-danger-700 hover:opacity-90'
                          }`}
                        >
                          <ShieldOff className="h-3.5 w-3.5" />
                          {u.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite User Modal */}
      <Modal
        open={inviteOpen}
        title="Invite Staff User"
        subtitle="Assign a staff role for accessing the Nu Engobgn admin portal."
        onClose={() => setInviteOpen(false)}
      >
        <form onSubmit={handleInvite} className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-ink">Full Name *</label>
            <input
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="e.g. Tigist Haile"
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="font-semibold text-ink">Work Email *</label>
            <input
              required
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="tigist@nuengobgn.et"
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="font-semibold text-ink">Role *</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as Role)}
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
            >
              <option value="CONTENT_EDITOR">CONTENT_EDITOR</option>
              <option value="ADMIN">ADMIN</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>
          </div>
          {errorMsg && <p className="font-medium text-danger-700">{errorMsg}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="rounded-lg border border-line px-4 py-2 font-semibold text-muted hover:bg-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-700"
            >
              Send Invite
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

