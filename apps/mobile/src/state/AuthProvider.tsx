import { useRouter, usePathname } from 'expo-router';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { GoogleAuthInput, LoginInput, RegisterInput } from '@nu/shared';
import { api } from '../api/endpoints';
import { isOfflineError, onSessionExpired } from '../api/client';
import { getRefreshToken } from '../api/tokenStore';
import { GUEST } from '../lib/keys';
import type { UserDto } from '../types/api';
import { purgeUserData, queryClient } from './queryClient';

type Status = 'loading' | 'guest' | 'authed';
interface AuthValue {
  status: Status;
  user: UserDto | null;
  /** Stable id used in cache keys. */
  uid: string;
  signIn: (i: LoginInput) => Promise<UserDto>;
  signInWithGoogle: (i: GoogleAuthInput) => Promise<UserDto>;
  register: (i: RegisterInput) => Promise<UserDto>;
  signOut: () => Promise<void>;
  setUser: (u: UserDto) => void;
  refreshUser: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
}
const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUserState] = useState<UserDto | null>(null);

  const toGuest = useCallback(() => {
    setUserState(null);
    setStatus('guest');
    purgeUserData();
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!(await getRefreshToken())) return alive && setStatus('guest');
      try {
        const me = await api.users.me();
        if (alive) {
          setUserState(me);
          setStatus('authed');
        }
      } catch (e) {
        // Offline at launch: keep the session, show cached content; the user object loads when back online.
        if (alive && isOfflineError(e)) setStatus('authed');
        else if (alive) toGuest();
      }
    })();
    const off = onSessionExpired(() => alive && toGuest());
    return () => {
      alive = false;
      off();
    };
  }, [toGuest]);

  const finishAuth = useCallback((u: UserDto) => {
    queryClient.removeQueries({
      predicate: (q) =>
        q.queryKey[0] !== 'categories' &&
        q.queryKey[0] !== 'regions' &&
        q.queryKey[0] !== 'services',
    });
    setUserState(u);
    setStatus('authed');
    return u;
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user,
      uid: user?.id ?? GUEST,
      signIn: async (i) => finishAuth(await api.auth.login(i)),
      signInWithGoogle: async (i) => finishAuth(await api.auth.google(i)),
      register: async (i) => finishAuth(await api.auth.register(i)),
      signOut: async () => {
        try {
          await api.auth.logout();
        } catch {
          /* tokens are cleared locally either way */
        }
        toGuest();
      },
      setUser: (u) => setUserState(u),
      refreshUser: async () => setUserState(await api.users.me()),
      deleteAccount: async (password) => {
        await api.users.deleteAccount(password);
        toGuest();
      },
    }),
    [status, user, finishAuth, toGuest],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}

/**
 * Guard for protected actions (UX-06): sends guests to login and returns them to `returnTo`
 * afterwards; sends unverified users to email verification when `verified` is required.
 * Returns true when the action may continue.
 */
export function useRequireAuth() {
  const { status, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  return useCallback(
    (opts: { verified?: boolean; returnTo?: string } = {}): boolean => {
      const returnTo = opts.returnTo ?? pathname;
      if (status !== 'authed') {
        router.push({ pathname: '/(auth)/login', params: { returnTo } });
        return false;
      }
      if (opts.verified && user && !user.emailVerified) {
        router.push({ pathname: '/(auth)/verify-email', params: { returnTo } });
        return false;
      }
      return true;
    },
    [status, user, router, pathname],
  );
}
