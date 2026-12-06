'use client';

import React, { useMemo, useState } from 'react';
import { Lock, Plus, Search, ShieldCheck, ShieldOff } from 'lucide-react';
import type { Role, UserStatus } from '@nu/shared';
import { Modal } from '@/components/Modal';
import { Pill, RoleBadge, UserStatusBadge } from '@/components/StatusBadge';
import { useAdminStore } from '@/data/adminStore';

const ROLES: Role[] = ['TOURIST', 'CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'];

export default function UsersPage() {
  const { state, currentAdmin, updateUserRole, updateUserStatus, toggleUserMfa, inviteUser } =
    useAdminStore();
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
        <div>
          <h1 className="text-xl font-bold text-ink">Users &amp; Roles</h1>
          <p className="mt-0.5 text-sm text-muted">
            Manage RBAC assignments, account status, and mandatory TOTP MFA for staff (Rule R-6).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setInviteOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Invite Staff User
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-surface p-3.5 shadow-card sm:grid-cols-3">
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
      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-[11px] font-semibold uppercase tracking-wide text-muted">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Assigned Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">MFA (TOTP)</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((u) => {
                const isSelf = u.id === currentAdmin.id;
                return (
                  <tr key={u.id} className="hover:bg-canvas">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-700 text-[11px] font-bold text-white">
                          {u.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)}
                        </span>
                        <div>
                          <div className="font-semibold text-ink">
                            {u.name}{' '}
                            {isSelf && <span className="text-[11px] text-brand-600">(You)</span>}
                          </div>
                          <div className="text-[11px] text-muted">{u.phone ?? 'No phone'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-ink">{u.email}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <RoleBadge role={u.role} />
                        {!isSelf && (
                          <select
                            aria-label={`Change role for ${u.name}`}
                            value={u.role}
                            onChange={(e) => updateUserRole(u.id, e.target.value as Role)}
                            className="rounded border border-line bg-canvas px-1.5 py-0.5 text-[11px] text-ink"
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
                    <td className="px-4 py-3">
                      <UserStatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleUserMfa(u.id)}
                        className="inline-flex items-center"
                        title="Toggle TOTP MFA enrollment"
                      >
                        {u.mfaEnabled ? (
                          <Pill variant="green">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            TOTP Enabled
                          </Pill>
                        ) : (
                          <Pill variant={u.role === 'TOURIST' ? 'gray' : 'amber'}>
                            <Lock className="h-3.5 w-3.5" />
                            {u.role === 'TOURIST' ? 'Optional' : 'Required'}
                          </Pill>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() =>
                            updateUserStatus(
                              u.id,
                              u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED',
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                            u.status === 'SUSPENDED'
                              ? 'border-brand-100 bg-brand-50 text-brand-700'
                              : 'border-danger-400/40 bg-danger-50 text-danger-700'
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
        subtitle="Staff roles enforce TOTP MFA enrollment on first sign-in."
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

