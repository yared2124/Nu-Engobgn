'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  LIMITS,
  type BookingStatus,
  type ContentStatus,
  type ReviewStatus,
  type Role,
  type UserStatus,
} from '@nu/shared';
import type {
  AdminAuditLog,
  AdminDestination,
  AdminOperationalSettings,
  AdminPermission,
  AdminProvider,
  AdminService,
  AdminStoreState,
  AdminUser,
} from '@/types/admin';
import {
  applyAdminBookingDecision,
  evaluatePublishChecklist,
  recomputeDestinationRatings,
} from './adminLogic';
import { buildAdminSeed } from './seed';

const STORAGE_KEY = 'nu.admin.store.v1';
const AUTH_STORAGE_KEY = 'nu.admin.auth.v1';
const SETTINGS_STORAGE_KEY = 'nu.admin.settings.v1';
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1').replace(
  /\/+$/,
  '',
);

export const ADMIN_PERMISSIONS: { key: AdminPermission; label: string; description: string }[] = [
  {
    key: 'manage_destinations',
    label: 'Manage Destinations',
    description: 'Create, edit, verify, and publish destination travel guides.',
  },
  {
    key: 'manage_providers',
    label: 'Manage Providers & Services',
    description: 'Add, edit, and verify hotels, tour guides, and tour packages.',
  },
  {
    key: 'approve_bookings',
    label: 'Approve & Reject Bookings',
    description: 'Confirm, reject, cancel, or complete traveler reservation requests.',
  },
  {
    key: 'moderate_reviews',
    label: 'Moderate Reviews',
    description: 'Publish, hide, remove reviews, and resolve traveler flags.',
  },
  {
    key: 'manage_users',
    label: 'Manage Staff & Permissions',
    description: 'Invite staff, assign roles, customize permissions, and suspend accounts.',
  },
  {
    key: 'view_audit_log',
    label: 'View Audit Log',
    description: 'Inspect and export the immutable administrative activity log.',
  },
  {
    key: 'edit_settings',
    label: 'Edit Workspace Settings',
    description: 'Modify SLA alert thresholds, booking limits, and sync preferences.',
  },
];

export function getDefaultPermissionsForRole(role: Role): AdminPermission[] {
  switch (role) {
    case 'SUPER_ADMIN':
      return ADMIN_PERMISSIONS.map((p) => p.key);
    case 'ADMIN':
      return [
        'manage_destinations',
        'manage_providers',
        'approve_bookings',
        'moderate_reviews',
        'view_audit_log',
      ];
    case 'CONTENT_EDITOR':
      return ['manage_destinations', 'manage_providers'];
    case 'TOURIST':
    default:
      return [];
  }
}

export function resolveUserPermissions(
  user: Pick<AdminUser, 'role' | 'permissions'>,
): AdminPermission[] {
  return user.permissions ?? getDefaultPermissionsForRole(user.role);
}

export const DEFAULT_OPERATIONAL_SETTINGS: AdminOperationalSettings = {
  slaAlertHours: LIMITS.BOOKING_ADMIN_ALERT_HOURS,
  pendingExpiryDays: LIMITS.BOOKING_PENDING_EXPIRY_DAYS,
  rejectionReasonMin: LIMITS.REJECTION_REASON_MIN,
  bookingLeadMonthsMax: LIMITS.BOOKING_LEAD_MONTHS_MAX,
  emailAlertsOnOverdue: true,
  emailAlertsOnFlaggedReview: true,
  autoRefreshOnFocus: true,
};

interface AdminContextValue {
  state: AdminStoreState;
  currentAdmin: AdminUser;
  operationalSettings: AdminOperationalSettings;
  authenticated: boolean;
  syncMode: 'live' | 'local';
  syncing: boolean;
  refreshState: () => Promise<void>;
  uploadImage: (file: File) => Promise<{ url: string; filename: string }>;
  switchAdmin: (userId: string) => void;
  loginAdmin: (email: string, password: string) => { ok: boolean; error?: string };
  logoutAdmin: () => void;
  updateCurrentAdminProfile: (input: { name: string; email: string; phone: string | null }) => void;
  changeCurrentAdminPassword: (input: { currentPassword: string; newPassword: string }) => {
    ok: boolean;
    error?: string;
  };
  updateOperationalSettings: (patch: Partial<AdminOperationalSettings>) => void;
  resetOperationalSettings: () => void;
  saveDestination: (input: AdminDestination) => void;
  setDestinationStatus: (id: string, status: ContentStatus) => void;
  verifyDestinationToday: (id: string) => void;
  toggleProviderVerified: (id: string) => void;
  saveProvider: (input: AdminProvider) => void;
  saveService: (providerId: string, service: AdminService) => void;
  decideBooking: (
    id: string,
    toStatus: BookingStatus,
    options?: { reason?: string; shareWithUser?: boolean; adminNote?: string },
  ) => void;
  moderateReview: (id: string, nextStatus: ReviewStatus, reason?: string) => void;
  dismissReviewReports: (id: string) => void;
  updateUserRole: (id: string, role: Role) => void;
  updateUserStatus: (id: string, status: UserStatus) => void;
  verifyUser: (id: string) => void;
  updateUserPermissions: (id: string, permissions: AdminPermission[]) => void;
  inviteUser: (input: {
    name: string;
    email: string;
    role: Role;
    permissions?: AdminPermission[];
  }) => void;
  resetDemoData: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

function makeAudit(
  actor: AdminUser,
  action: string,
  entityType: AdminAuditLog['entityType'],
  entityId: string,
  summary: Record<string, unknown>,
): AdminAuditLog {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: actor.id,
    actorName: actor.name,
    actorEmail: actor.email,
    action,
    entityType,
    entityId,
    summary,
    ip: '127.0.0.1',
    createdAt: new Date().toISOString(),
  };
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AdminStoreState>(() => buildAdminSeed());
  const [operationalSettings, setOperationalSettings] = useState<AdminOperationalSettings>(
    DEFAULT_OPERATIONAL_SETTINGS,
  );
  const [authenticated, setAuthenticated] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [syncMode, setSyncMode] = useState<'live' | 'local'>('local');
  const [syncing, setSyncing] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      const savedAuth = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (savedAuth === 'logged_out') setAuthenticated(false);
      const savedSettings = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as Partial<AdminOperationalSettings>;
        setOperationalSettings({ ...DEFAULT_OPERATIONAL_SETTINGS, ...parsed });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const currentAdmin = useMemo(() => {
    return (
      state.users.find((u) => u.id === state.currentAdminId) ??
      state.users.find((u) => u.role === 'SUPER_ADMIN') ??
      state.users[0]!
    );
  }, [state.users, state.currentAdminId]);

  const apiRequest = useCallback(
    async <T,>(method: string, path: string, body?: unknown): Promise<T> => {
      const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Admin-Id': stateRef.current.currentAdminId,
      };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const res = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      const parsed = text ? (JSON.parse(text) as unknown) : null;
      if (!res.ok) {
        const msg =
          (parsed as { error?: { message?: string } } | null)?.error?.message ??
          `Request failed (${res.status})`;
        throw new Error(msg);
      }
      return parsed as T;
    },
    [],
  );

  const refreshState = useCallback(async () => {
    setSyncing(true);
    try {
      const remote = await apiRequest<AdminStoreState>('GET', '/admin/state');
      if (remote && Array.isArray(remote.destinations) && Array.isArray(remote.bookings)) {
        setState(remote);
        setSyncMode('live');
        return;
      }
    } catch {
      setSyncMode('local');
    } finally {
      setSyncing(false);
    }
  }, [apiRequest]);

  // Initial load: prefer live shared server; fall back to localStorage/seed if offline
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const remote = await apiRequest<AdminStoreState>('GET', '/admin/state');
        if (active && remote && Array.isArray(remote.destinations)) {
          setState(remote);
          setSyncMode('live');
          setHydrated(true);
          return;
        }
      } catch {
        // Shared server not running; use local storage fallback
      }
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as AdminStoreState;
          if (parsed && Array.isArray(parsed.destinations) && Array.isArray(parsed.bookings)) {
            setState(parsed);
          }
        }
      } catch {
        // ignore corrupted local storage
      }
      setSyncMode('local');
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, [apiRequest]);

  // Auto-refresh live state when admin tab regains focus so Mobile bookings/reviews appear immediately
  useEffect(() => {
    if (!operationalSettings.autoRefreshOnFocus) return;
    const onFocus = () => {
      void refreshState();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshState, operationalSettings.autoRefreshOnFocus]);

  useEffect(() => {
    if (!hydrated || syncMode === 'live') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated, syncMode]);

  const syncMutation = useCallback(
    (method: string, path: string, body?: unknown) => {
      void apiRequest<AdminStoreState>(method, path, body)
        .then((remote) => {
          setState(remote);
          setSyncMode('live');
        })
        .catch(() => {
          // Local optimistic state remains intact if offline
        });
    },
    [apiRequest],
  );

  const uploadImage = useCallback(
    async (file: File): Promise<{ url: string; filename: string }> => {
      const form = new FormData();
      form.append('file', file, file.name);
      const res = await fetch(`${API_URL}/admin/uploads`, {
        method: 'POST',
        body: form,
      });
      const text = await res.text();
      const parsed = text
        ? (JSON.parse(text) as { url?: string; filename?: string; error?: { message?: string } })
        : null;
      if (!res.ok || !parsed?.url) {
        throw new Error(
          parsed?.error?.message ??
            'Image upload failed. Make sure the shared mock server is running on port 3000.',
        );
      }
      setSyncMode('live');
      return { url: parsed.url, filename: parsed.filename ?? file.name };
    },
    [],
  );

  const switchAdmin = useCallback(
    (userId: string) => {
      setState((prev) => ({ ...prev, currentAdminId: userId, mfaVerified: true }));
      syncMutation('POST', '/admin/switch-admin', { userId });
    },
    [syncMutation],
  );

  const loginAdmin = useCallback(
    (email: string, password: string): { ok: boolean; error?: string } => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) return { ok: false, error: 'Enter your staff email address.' };
      if (password.trim().length < 4) {
        return { ok: false, error: 'Password must be at least 4 characters.' };
      }
      const match = stateRef.current.users.find(
        (u) => u.email.toLowerCase() === cleanEmail && u.role !== 'TOURIST',
      );
      if (!match) {
        return { ok: false, error: 'No active staff account found for that email.' };
      }
      if (match.status === 'SUSPENDED' || match.status === 'DELETED') {
        return { ok: false, error: 'This staff account is suspended.' };
      }
      setState((prev) => ({
        ...prev,
        currentAdminId: match.id,
        auditLogs: [
          makeAudit(match, 'ADMIN_LOGIN', 'Session', match.id, { email: match.email }),
          ...prev.auditLogs,
        ],
      }));
      setAuthenticated(true);
      try {
        window.localStorage.setItem(AUTH_STORAGE_KEY, 'logged_in');
      } catch {
        // ignore
      }
      syncMutation('POST', '/admin/switch-admin', { userId: match.id });
      return { ok: true };
    },
    [syncMutation],
  );

  const logoutAdmin = useCallback(() => {
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
      return {
        ...prev,
        auditLogs: [
          makeAudit(actor, 'ADMIN_LOGOUT', 'Session', actor.id, { email: actor.email }),
          ...prev.auditLogs,
        ],
      };
    });
    setAuthenticated(false);
    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, 'logged_out');
    } catch {
      // ignore
    }
  }, []);

  const updateCurrentAdminProfile = useCallback(
    (input: { name: string; email: string; phone: string | null }) => {
      const cleanName = input.name.trim();
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanPhone = input.phone?.trim() ? input.phone.trim() : null;
      if (cleanName.length < 2) {
        throw new Error('Full name must be at least 2 characters.');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        throw new Error('Enter a valid email address.');
      }
      const actorId = stateRef.current.currentAdminId;
      const emailTaken = stateRef.current.users.some(
        (u) => u.id !== actorId && u.email.toLowerCase() === cleanEmail && u.status !== 'DELETED',
      );
      if (emailTaken) {
        throw new Error('Another account already uses that email address.');
      }

      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const updatedActor: AdminUser = {
          ...actor,
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
        };
        return {
          ...prev,
          users: prev.users.map((u) => (u.id === actor.id ? updatedActor : u)),
          auditLogs: [
            makeAudit(updatedActor, 'ADMIN_PROFILE_UPDATED', 'User', updatedActor.email, {
              name: cleanName,
              email: cleanEmail,
              phone: cleanPhone,
            }),
            ...prev.auditLogs,
          ],
        };
      });
    },
    [],
  );

  const changeCurrentAdminPassword = useCallback(
    (input: { currentPassword: string; newPassword: string }): { ok: boolean; error?: string } => {
      if (input.currentPassword.trim().length < 4) {
        return { ok: false, error: 'Enter your current password.' };
      }
      if (input.newPassword.trim().length < 8) {
        return { ok: false, error: 'New password must be at least 8 characters.' };
      }
      if (input.currentPassword === input.newPassword) {
        return { ok: false, error: 'New password must differ from your current password.' };
      }
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        return {
          ...prev,
          auditLogs: [
            makeAudit(actor, 'ADMIN_PASSWORD_CHANGED', 'Session', actor.email, {
              updatedAt: new Date().toISOString(),
            }),
            ...prev.auditLogs,
          ],
        };
      });
      return { ok: true };
    },
    [],
  );

  const updateOperationalSettings = useCallback((patch: Partial<AdminOperationalSettings>) => {
    setOperationalSettings((prev) => {
      const next: AdminOperationalSettings = {
        ...prev,
        ...patch,
        slaAlertHours: Math.min(
          168,
          Math.max(1, Math.round(patch.slaAlertHours ?? prev.slaAlertHours)),
        ),
        pendingExpiryDays: Math.min(
          30,
          Math.max(1, Math.round(patch.pendingExpiryDays ?? prev.pendingExpiryDays)),
        ),
        rejectionReasonMin: Math.min(
          200,
          Math.max(3, Math.round(patch.rejectionReasonMin ?? prev.rejectionReasonMin)),
        ),
        bookingLeadMonthsMax: Math.min(
          36,
          Math.max(1, Math.round(patch.bookingLeadMonthsMax ?? prev.bookingLeadMonthsMax)),
        ),
      };
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      setState((curr) => {
        const actor = curr.users.find((u) => u.id === curr.currentAdminId) ?? curr.users[0]!;
        return {
          ...curr,
          auditLogs: [
            makeAudit(actor, 'OPERATIONAL_SETTINGS_UPDATED', 'Settings', 'operational', {
              ...patch,
            }),
            ...curr.auditLogs,
          ],
        };
      });
      return next;
    });
  }, []);

  const resetOperationalSettings = useCallback(() => {
    setOperationalSettings(DEFAULT_OPERATIONAL_SETTINGS);
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(DEFAULT_OPERATIONAL_SETTINGS),
      );
    } catch {
      // ignore
    }
  }, []);

  const saveDestination = useCallback(
    (input: AdminDestination) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const exists = prev.destinations.some((d) => d.id === input.id);
        const updated = exists
          ? prev.destinations.map((d) =>
              d.id === input.id ? { ...input, updatedAt: new Date().toISOString() } : d,
            )
          : [{ ...input, updatedAt: new Date().toISOString() }, ...prev.destinations];
        return {
          ...prev,
          destinations: recomputeDestinationRatings(updated, prev.reviews),
          auditLogs: [
            makeAudit(
              actor,
              exists ? 'DESTINATION_UPDATED' : 'DESTINATION_CREATED',
              'Destination',
              input.slug,
              { name: input.name, region: input.region, status: input.status },
            ),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('POST', '/admin/destinations', input);
    },
    [syncMutation],
  );

  const setDestinationStatus = useCallback(
    (id: string, status: ContentStatus) => {
      const target = stateRef.current.destinations.find((d) => d.id === id);
      if (!target) return;
      // Validate synchronously BEFORE setState so caller try/catch shows an inline error cleanly
      if (status === 'PUBLISHED' && !evaluatePublishChecklist(target).ready) {
        throw new Error(
          'Destination fails the Publish Checklist. Complete all required items first.',
        );
      }
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const cur = prev.destinations.find((d) => d.id === id);
        if (!cur) return prev;
        const nowIso = new Date().toISOString();
        return {
          ...prev,
          destinations: prev.destinations.map((d) =>
            d.id === id
              ? {
                  ...d,
                  status,
                  publishedAt: status === 'PUBLISHED' ? (d.publishedAt ?? nowIso) : d.publishedAt,
                  updatedAt: nowIso,
                }
              : d,
          ),
          auditLogs: [
            makeAudit(actor, `DESTINATION_${status}`, 'Destination', cur.slug, {
              from: cur.status,
              to: status,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('PATCH', `/admin/destinations/${id}/status`, { status });
    },
    [syncMutation],
  );

  const verifyDestinationToday = useCallback(
    (id: string) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const target = prev.destinations.find((d) => d.id === id);
        if (!target) return prev;
        const today = new Date().toISOString().slice(0, 10);
        return {
          ...prev,
          destinations: prev.destinations.map((d) =>
            d.id === id ? { ...d, lastVerifiedAt: today, updatedAt: new Date().toISOString() } : d,
          ),
          auditLogs: [
            makeAudit(actor, 'DESTINATION_VERIFIED', 'Destination', target.slug, {
              lastVerifiedAt: today,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('POST', `/admin/destinations/${id}/verify`);
    },
    [syncMutation],
  );

  const toggleProviderVerified = useCallback(
    (id: string) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const target = prev.providers.find((p) => p.id === id);
        if (!target) return prev;
        const next = !target.isVerified;
        return {
          ...prev,
          providers: prev.providers.map((p) =>
            p.id === id
              ? { ...p, isVerified: next, verifiedAt: next ? new Date().toISOString() : null }
              : p,
          ),
          auditLogs: [
            makeAudit(
              actor,
              next ? 'PROVIDER_VERIFIED' : 'PROVIDER_UNVERIFIED',
              'Provider',
              target.name,
              {
                isVerified: next,
                region: target.region,
              },
            ),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('POST', `/admin/providers/${id}/toggle-verify`);
    },
    [syncMutation],
  );

  const saveProvider = useCallback(
    (input: AdminProvider) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const exists = prev.providers.some((p) => p.id === input.id);
        const providers = exists
          ? prev.providers.map((p) => (p.id === input.id ? input : p))
          : [input, ...prev.providers];
        return {
          ...prev,
          providers,
          auditLogs: [
            makeAudit(
              actor,
              exists ? 'PROVIDER_UPDATED' : 'PROVIDER_CREATED',
              'Provider',
              input.name,
              {
                region: input.region,
                isVerified: input.isVerified,
              },
            ),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('POST', '/admin/providers', input);
    },
    [syncMutation],
  );

  const saveService = useCallback(
    (providerId: string, service: AdminService) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const providers = prev.providers.map((p) => {
          if (p.id !== providerId) return p;
          const exists = p.services.some((s) => s.id === service.id);
          const services = exists
            ? p.services.map((s) => (s.id === service.id ? service : s))
            : [...p.services, service];
          return { ...p, services };
        });
        return {
          ...prev,
          providers,
          auditLogs: [
            makeAudit(actor, 'SERVICE_SAVED', 'Service', service.name, {
              providerId,
              type: service.type,
              status: service.status,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('POST', `/admin/providers/${providerId}/services`, service);
    },
    [syncMutation],
  );

  const decideBooking = useCallback(
    (
      id: string,
      toStatus: BookingStatus,
      options: { reason?: string; shareWithUser?: boolean; adminNote?: string } = {},
    ) => {
      const prevSnapshot = stateRef.current;
      const actor =
        prevSnapshot.users.find((u) => u.id === prevSnapshot.currentAdminId) ??
        prevSnapshot.users[0]!;
      const target = prevSnapshot.bookings.find((b) => b.id === id);
      if (!target) return;
      // Validate synchronously BEFORE setState so caller try/catch displays inline errors cleanly
      const updatedBooking = applyAdminBookingDecision(target, toStatus, actor.name, options);

      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === id ? updatedBooking : b)),
        auditLogs: [
          makeAudit(actor, `BOOKING_${toStatus}`, 'Booking', target.code, {
            from: target.status,
            to: toStatus,
            service: target.serviceName,
            reason: options.reason ?? null,
          }),
          ...prev.auditLogs,
        ],
      }));
      syncMutation('POST', `/admin/bookings/${id}/decide`, { toStatus, ...options });
    },
    [syncMutation],
  );

  const moderateReview = useCallback(
    (id: string, nextStatus: ReviewStatus, reason?: string) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const target = prev.reviews.find((r) => r.id === id);
        if (!target) return prev;
        const reviews = prev.reviews.map((r) =>
          r.id === id
            ? {
                ...r,
                status: nextStatus,
                moderationReason: reason ?? r.moderationReason,
                reports:
                  nextStatus === 'HIDDEN' || nextStatus === 'REMOVED'
                    ? r.reports.map((rep) => ({ ...rep, status: 'RESOLVED' as const }))
                    : r.reports,
                updatedAt: new Date().toISOString(),
              }
            : r,
        );
        return {
          ...prev,
          reviews,
          destinations: recomputeDestinationRatings(prev.destinations, reviews),
          auditLogs: [
            makeAudit(actor, `REVIEW_${nextStatus}`, 'Review', target.id, {
              destination: target.destinationName,
              from: target.status,
              to: nextStatus,
              reason: reason ?? null,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('POST', `/admin/reviews/${id}/moderate`, { nextStatus, reason });
    },
    [syncMutation],
  );

  const dismissReviewReports = useCallback(
    (id: string) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const target = prev.reviews.find((r) => r.id === id);
        if (!target) return prev;
        return {
          ...prev,
          reviews: prev.reviews.map((r) =>
            r.id === id
              ? {
                  ...r,
                  reports: r.reports.map((rep) => ({ ...rep, status: 'DISMISSED' as const })),
                }
              : r,
          ),
          auditLogs: [
            makeAudit(actor, 'REVIEW_REPORTS_DISMISSED', 'Review', target.id, {
              destination: target.destinationName,
              reportCount: target.reports.length,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('POST', `/admin/reviews/${id}/dismiss-reports`);
    },
    [syncMutation],
  );

  const updateUserRole = useCallback(
    (id: string, role: Role) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const target = prev.users.find((u) => u.id === id);
        if (!target) return prev;
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === id ? { ...u, role, permissions: getDefaultPermissionsForRole(role) } : u,
          ),
          auditLogs: [
            makeAudit(actor, 'USER_ROLE_CHANGED', 'User', target.email, {
              from: target.role,
              to: role,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('PATCH', `/admin/users/${id}/role`, { role });
    },
    [syncMutation],
  );

  const updateUserStatus = useCallback(
    (id: string, status: UserStatus) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const target = prev.users.find((u) => u.id === id);
        if (!target) return prev;
        return {
          ...prev,
          users: prev.users.map((u) => (u.id === id ? { ...u, status } : u)),
          auditLogs: [
            makeAudit(actor, `USER_STATUS_${status}`, 'User', target.email, {
              from: target.status,
              to: status,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('PATCH', `/admin/users/${id}/status`, { status });
    },
    [syncMutation],
  );

  const verifyUser = useCallback(
    (id: string) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const target = prev.users.find((u) => u.id === id);
        if (!target) return prev;
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === id ? { ...u, status: 'ACTIVE', emailVerified: true } : u,
          ),
          auditLogs: [
            makeAudit(actor, 'USER_VERIFIED', 'User', target.email, {
              previousStatus: target.status,
              status: 'ACTIVE',
            }),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('PATCH', `/admin/users/${id}/status`, { status: 'ACTIVE' });
    },
    [syncMutation],
  );

  const updateUserPermissions = useCallback((id: string, permissions: AdminPermission[]) => {
    const unique = Array.from(new Set(permissions));
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
      const target = prev.users.find((u) => u.id === id);
      if (!target) return prev;
      return {
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, permissions: unique } : u)),
        auditLogs: [
          makeAudit(actor, 'USER_PERMISSIONS_UPDATED', 'User', target.email, {
            count: unique.length,
            permissions: unique,
          }),
          ...prev.auditLogs,
        ],
      };
    });
  }, []);

  const inviteUser = useCallback(
    (input: { name: string; email: string; role: Role; permissions?: AdminPermission[] }) => {
      const email = input.email.trim().toLowerCase();
      // Validate synchronously BEFORE setState so caller try/catch displays inline errors cleanly
      if (
        stateRef.current.users.some(
          (u) => u.email.toLowerCase() === email && u.status !== 'DELETED',
        )
      ) {
        throw new Error('A user with this email already exists.');
      }
      const assignedPermissions = input.permissions ?? getDefaultPermissionsForRole(input.role);
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const newUser: AdminUser = {
          id: `adm-${Date.now()}`,
          name: input.name.trim(),
          email,
          phone: null,
          role: input.role,
          status: 'UNVERIFIED',
          emailVerified: false,
          mfaEnabled: input.role !== 'TOURIST',
          permissions: assignedPermissions,
          lastLoginAt: null,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          users: [newUser, ...prev.users],
          auditLogs: [
            makeAudit(actor, 'USER_INVITED', 'User', newUser.email, {
              role: newUser.role,
              mfaRequired: newUser.role !== 'TOURIST',
            }),
            ...prev.auditLogs,
          ],
        };
      });
      syncMutation('POST', '/admin/users/invite', input);
    },
    [syncMutation],
  );

  const resetDemoData = useCallback(() => {
    const fresh = buildAdminSeed();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    syncMutation('POST', '/admin/reset');
  }, [syncMutation]);

  const value = useMemo<AdminContextValue>(
    () => ({
      state,
      currentAdmin,
      operationalSettings,
      authenticated,
      syncMode,
      syncing,
      refreshState,
      uploadImage,
      switchAdmin,
      loginAdmin,
      logoutAdmin,
      updateCurrentAdminProfile,
      changeCurrentAdminPassword,
      updateOperationalSettings,
      resetOperationalSettings,
      saveDestination,
      setDestinationStatus,
      verifyDestinationToday,
      toggleProviderVerified,
      saveProvider,
      saveService,
      decideBooking,
      moderateReview,
      dismissReviewReports,
      updateUserRole,
      updateUserStatus,
      verifyUser,
      updateUserPermissions,
      inviteUser,
      resetDemoData,
    }),
    [
      state,
      currentAdmin,
      operationalSettings,
      authenticated,
      syncMode,
      syncing,
      refreshState,
      uploadImage,
      switchAdmin,
      loginAdmin,
      logoutAdmin,
      updateCurrentAdminProfile,
      changeCurrentAdminPassword,
      updateOperationalSettings,
      resetOperationalSettings,
      saveDestination,
      setDestinationStatus,
      verifyDestinationToday,
      toggleProviderVerified,
      saveProvider,
      saveService,
      decideBooking,
      moderateReview,
      dismissReviewReports,
      updateUserRole,
      updateUserStatus,
      verifyUser,
      updateUserPermissions,
      inviteUser,
      resetDemoData,
    ],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdminStore(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdminStore must be used inside AdminProvider');
  return ctx;
}
