'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { BookingStatus, ContentStatus, ReviewStatus, Role, UserStatus } from '@nu/shared';
import type {
  AdminAuditLog,
  AdminDestination,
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

interface AdminContextValue {
  state: AdminStoreState;
  currentAdmin: AdminUser;
  hydrated: boolean;
  switchAdmin: (userId: string) => void;
  verifyMfaCode: (code: string) => boolean;
  setMfaLocked: () => void;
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
  toggleUserMfa: (id: string) => void;
  inviteUser: (input: { name: string; email: string; role: Role }) => void;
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
    ip: '196.188.45.12',
    createdAt: new Date().toISOString(),
  };
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AdminStoreState>(() => buildAdminSeed());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AdminStoreState;
        if (parsed && Array.isArray(parsed.destinations) && Array.isArray(parsed.bookings)) {
          setState(parsed);
        }
      }
    } catch {
      // ignore corrupted local storage and keep seed
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  const currentAdmin = useMemo(() => {
    return (
      state.users.find((u) => u.id === state.currentAdminId) ??
      state.users.find((u) => u.role === 'SUPER_ADMIN') ??
      state.users[0]!
    );
  }, [state.users, state.currentAdminId]);

  const switchAdmin = useCallback((userId: string) => {
    setState((prev) => ({ ...prev, currentAdminId: userId, mfaVerified: true }));
  }, []);

  const verifyMfaCode = useCallback((code: string) => {
    const clean = code.trim();
    if (!/^\d{6}$/.test(clean)) return false;
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
      return {
        ...prev,
        mfaVerified: true,
        auditLogs: [
          makeAudit(actor, 'ADMIN_MFA_VERIFIED', 'Session', actor.id, { method: 'TOTP' }),
          ...prev.auditLogs,
        ],
      };
    });
    return true;
  }, []);

  const setMfaLocked = useCallback(() => {
    setState((prev) => ({ ...prev, mfaVerified: false }));
  }, []);

  const saveDestination = useCallback((input: AdminDestination) => {
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
      const exists = prev.destinations.some((d) => d.id === input.id);
      const updated = exists
        ? prev.destinations.map((d) => (d.id === input.id ? { ...input, updatedAt: new Date().toISOString() } : d))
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
  }, []);

  const setDestinationStatus = useCallback((id: string, status: ContentStatus) => {
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
      const target = prev.destinations.find((d) => d.id === id);
      if (!target) return prev;
      if (status === 'PUBLISHED' && !evaluatePublishChecklist(target).ready) {
        throw new Error('Destination fails the Publish Checklist. Complete all required items first.');
      }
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
          makeAudit(actor, `DESTINATION_${status}`, 'Destination', target.slug, {
            from: target.status,
            to: status,
          }),
          ...prev.auditLogs,
        ],
      };
    });
  }, []);

  const verifyDestinationToday = useCallback((id: string) => {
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
  }, []);

  const toggleProviderVerified = useCallback((id: string) => {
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
          makeAudit(actor, next ? 'PROVIDER_VERIFIED' : 'PROVIDER_UNVERIFIED', 'Provider', target.name, {
            isVerified: next,
            region: target.region,
          }),
          ...prev.auditLogs,
        ],
      };
    });
  }, []);

  const saveProvider = useCallback((input: AdminProvider) => {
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
          makeAudit(actor, exists ? 'PROVIDER_UPDATED' : 'PROVIDER_CREATED', 'Provider', input.name, {
            region: input.region,
            isVerified: input.isVerified,
          }),
          ...prev.auditLogs,
        ],
      };
    });
  }, []);

  const saveService = useCallback((providerId: string, service: AdminService) => {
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
  }, []);

  const decideBooking = useCallback(
    (
      id: string,
      toStatus: BookingStatus,
      options: { reason?: string; shareWithUser?: boolean; adminNote?: string } = {},
    ) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
        const target = prev.bookings.find((b) => b.id === id);
        if (!target) return prev;
        const updatedBooking = applyAdminBookingDecision(target, toStatus, actor.name, options);
        return {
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
        };
      });
    },
    [],
  );

  const moderateReview = useCallback((id: string, nextStatus: ReviewStatus, reason?: string) => {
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
  }, []);

  const dismissReviewReports = useCallback((id: string) => {
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
      const target = prev.reviews.find((r) => r.id === id);
      if (!target) return prev;
      return {
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === id
            ? { ...r, reports: r.reports.map((rep) => ({ ...rep, status: 'DISMISSED' as const })) }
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
  }, []);

  const updateUserRole = useCallback((id: string, role: Role) => {
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
      const target = prev.users.find((u) => u.id === id);
      if (!target) return prev;
      return {
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, role } : u)),
        auditLogs: [
          makeAudit(actor, 'USER_ROLE_CHANGED', 'User', target.email, {
            from: target.role,
            to: role,
          }),
          ...prev.auditLogs,
        ],
      };
    });
  }, []);

  const updateUserStatus = useCallback((id: string, status: UserStatus) => {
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
  }, []);

  const toggleUserMfa = useCallback((id: string) => {
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
      const target = prev.users.find((u) => u.id === id);
      if (!target) return prev;
      const next = !target.mfaEnabled;
      return {
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, mfaEnabled: next } : u)),
        auditLogs: [
          makeAudit(actor, next ? 'USER_MFA_ENABLED' : 'USER_MFA_RESET', 'User', target.email, {
            mfaEnabled: next,
          }),
          ...prev.auditLogs,
        ],
      };
    });
  }, []);

  const inviteUser = useCallback((input: { name: string; email: string; role: Role }) => {
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.currentAdminId) ?? prev.users[0]!;
      const email = input.email.trim().toLowerCase();
      if (prev.users.some((u) => u.email.toLowerCase() === email)) {
        throw new Error('A user with this email already exists.');
      }
      const newUser: AdminUser = {
        id: `adm-${Date.now()}`,
        name: input.name.trim(),
        email,
        phone: null,
        role: input.role,
        status: 'UNVERIFIED',
        emailVerified: false,
        mfaEnabled: input.role !== 'TOURIST',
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
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = buildAdminSeed();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<AdminContextValue>(
    () => ({
      state,
      currentAdmin,
      hydrated,
      switchAdmin,
      verifyMfaCode,
      setMfaLocked,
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
      toggleUserMfa,
      inviteUser,
      resetDemoData,
    }),
    [
      state,
      currentAdmin,
      hydrated,
      switchAdmin,
      verifyMfaCode,
      setMfaLocked,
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
      toggleUserMfa,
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

