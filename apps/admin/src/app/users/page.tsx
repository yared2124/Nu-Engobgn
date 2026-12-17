'use client';

import React, { useMemo, useState } from 'react';
import { BadgeCheck, Check, Plus, Search, ShieldCheck, ShieldOff } from 'lucide-react';
import type { Role, UserStatus } from '@nu/shared';
import { Modal } from '@/components/Modal';
import { Pill, RoleBadge, UserStatusBadge } from '@/components/StatusBadge';
import {
  ADMIN_PERMISSIONS,
  getDefaultPermissionsForRole,
  resolveUserPermissions,
  useAdminStore,
} from '@/data/adminStore';
import type { AdminPermission, AdminUser } from '@/types/admin';

const ROLES: Role[] = ['TOURIST', 'CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'];

function PermissionCheckboxes({
  selected,
  onChange,
  disabled = false,
}: {
  selected: AdminPermission[];
  onChange: (next: AdminPermission[]) => void;
  disabled?: boolean;
}) {
  const toggle = (key: AdminPermission) => {
    if (disabled) return;
    if (selected.includes(key)) {
      onChange(selected.filter((p) => p !== key));
    } else {
      onChange([...selected, key]);
    }
  };

  return (
    <div className="space-y-2">
      {ADMIN_PERMISSIONS.map((perm) => {
        const checked = selected.includes(perm.key);
        return (
          <label
            key={perm.key}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition ${
              checked
                ? 'border-brand-300/70 bg-brand-50/50'
                : 'border-line bg-canvas hover:bg-subtle/60'
            } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled}
              onChange={() => toggle(perm.key)}
              className="sr-only"
            />
            <span
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                checked ? 'border-brand-500 bg-brand-500 text-white' : 'border-hint/60 bg-surface'
              }`}
            >
              {checked && <Check className="h-3 w-3" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-ink">{perm.label}</span>
              <span className="mt-0.5 block text-[11px] text-muted">{perm.description}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

export default function UsersPage() {
  const {
    state,
    currentAdmin,
    updateUserRole,
    updateUserStatus,
    verifyUser,
    updateUserPermissions,
    inviteUser,
  } = useAdminStore();
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | UserStatus>('ALL');
  const [query, setQuery] = useState('');

  // Invite Staff User modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('CONTENT_EDITOR');
  const [invitePerms, setInvitePerms] = useState<AdminPermission[]>(() =>
    getDefaultPermissionsForRole('CONTENT_EDITOR'),
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit Permissions modal state
  const [permTarget, setPermTarget] = useState<AdminUser | null>(null);
  const [draftPerms, setDraftPerms] = useState<AdminPermission[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.users, roleFilter, statusFilter, query]);

  const openPermModal = (user: AdminUser) => {
    setPermTarget(user);
    setDraftPerms(resolveUserPermissions(user));
  };

  const handleSavePermissions = () => {
    if (!permTarget) return;
    updateUserPermissions(permTarget.id, draftPerms);
    setPermTarget(null);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      inviteUser({
        name: inviteName,
        email: inviteEmail,
        role: inviteRole,
        permissions: invitePerms,
      });
      setInviteOpen(false);
      setInviteName('');
      setInviteEmail('');
      setInviteRole('CONTENT_EDITOR');
      setInvitePerms(getDefaultPermissionsForRole('CONTENT_EDITOR'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to invite user.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setInviteRole('CONTENT_EDITOR');
            setInvitePerms(getDefaultPermissionsForRole('CONTENT_EDITOR'));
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
                <th className="px-4 py-3.5 text-center">Permissions</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((u) => {
                const isSelf = u.id === currentAdmin.id;
                const perms = resolveUserPermissions(u);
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
                      <button
                        type="button"
                        onClick={() => openPermModal(u)}
                        className="inline-flex items-center transition hover:opacity-85"
                        title={`Edit permissions for ${u.name}`}
                      >
                        {perms.length === 0 ? (
                          <Pill variant="gray">Mobile only</Pill>
                        ) : (
                          <Pill
                            variant={perms.length === ADMIN_PERMISSIONS.length ? 'navy' : 'green'}
                          >
                            <ShieldCheck className="h-3 w-3" />
                            {perms.length} / {ADMIN_PERMISSIONS.length} enabled
                          </Pill>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-center align-middle">
                      <UserStatusBadge status={u.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {u.status === 'UNVERIFIED' && (
                          <button
                            type="button"
                            onClick={() => verifyUser(u.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
                          >
                            <BadgeCheck className="h-3.5 w-3.5" />
                            Verify
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openPermModal(u)}
                          className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink transition hover:bg-subtle"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-muted" />
                          Permissions
                        </button>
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
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit User Permissions Modal (Checkboxes) */}
      <Modal
        open={Boolean(permTarget)}
        title={permTarget ? `Permissions • ${permTarget.name}` : 'User Permissions'}
        subtitle={
          permTarget
            ? `${permTarget.email} (${permTarget.role.replace('_', ' ')}) — check or uncheck portal capabilities`
            : undefined
        }
        onClose={() => setPermTarget(null)}
        maxWidth="max-w-xl"
      >
        {permTarget && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-muted tabular-nums">
                {draftPerms.length} of {ADMIN_PERMISSIONS.length} permissions enabled
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDraftPerms(ADMIN_PERMISSIONS.map((p) => p.key))}
                  className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-subtle"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() => setDraftPerms(getDefaultPermissionsForRole(permTarget.role))}
                  className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-subtle"
                >
                  Role defaults
                </button>
                <button
                  type="button"
                  onClick={() => setDraftPerms([])}
                  className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-muted transition hover:bg-subtle hover:text-ink"
                >
                  Clear
                </button>
              </div>
            </div>

            <PermissionCheckboxes selected={draftPerms} onChange={setDraftPerms} />

            <div className="flex justify-end gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => setPermTarget(null)}
                className="rounded-full border border-line px-4 py-2 font-semibold text-muted transition hover:bg-subtle"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePermissions}
                className="rounded-full bg-brand-500 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                Save Permissions
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Invite User Modal */}
      <Modal
        open={inviteOpen}
        title="Invite Staff User"
        subtitle="Assign a role and customize portal permissions with checkboxes."
        onClose={() => setInviteOpen(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleInvite} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="font-semibold text-ink">Full Name *</label>
              <input
                required
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="e.g. Tigist Haile"
                className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-ink focus:border-brand-500 focus:bg-surface focus:outline-none"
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
                className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-ink focus:border-brand-500 focus:bg-surface focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-ink">Role *</label>
            <select
              value={inviteRole}
              onChange={(e) => {
                const nextRole = e.target.value as Role;
                setInviteRole(nextRole);
                setInvitePerms(getDefaultPermissionsForRole(nextRole));
              }}
              className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-ink focus:border-brand-500 focus:bg-surface focus:outline-none"
            >
              <option value="CONTENT_EDITOR">CONTENT_EDITOR</option>
              <option value="ADMIN">ADMIN</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="font-semibold text-ink">Permissions</label>
              <span className="text-[11px] tabular-nums text-muted">
                {invitePerms.length} / {ADMIN_PERMISSIONS.length} selected
              </span>
            </div>
            <PermissionCheckboxes selected={invitePerms} onChange={setInvitePerms} />
          </div>
          {errorMsg && <p className="font-medium text-danger-700">{errorMsg}</p>}
          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="rounded-full border border-line px-4 py-2 font-semibold text-muted transition hover:bg-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-brand-500 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              Send Invite
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
