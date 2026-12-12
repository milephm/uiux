import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import {
  adminLogin, adminLogout, adminOverview, ApiFailure, approveRegistration, rejectRegistration, setBookingStatus, setCorrectionStatus,
} from '../api/client';
import type { BookingRequest } from '../domain/types';
import type { AdminOverview } from '../shared/api';

export const ADMIN_SIGN_IN_AGAIN = 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.';

interface AdminState {
  /** `unknown` until the server has answered whether this browser holds an admin session. */
  status: 'unknown' | 'in' | 'out';
  overview: AdminOverview | null;
  /** Why the user was sent back to sign in (the session ended while signed in), or null. */
  notice: string | null;
  /** The latest overview read failed for a reason other than a missing session. */
  loadFailed: boolean;
  /** Server clock minus device clock at the latest overview. */
  clockOffsetMs: number;
  refresh(): Promise<void>;
  /** Throws `ApiFailure` when the server refuses; the caller shows its message. */
  login(username: string, password: string): Promise<void>;
  /** Throws `ApiFailure` when the server may not have ended the session; the user stays signed in. */
  logout(): Promise<void>;
  /** Throws `ApiFailure` (other than a missing session, which signs out). */
  setCorrection(id: string, status: 'rejected' | 'pending'): Promise<void>;
  setBooking(id: string, status: BookingRequest['status']): Promise<void>;
  /** Makes an unlisted stall from the request and returns its id. */
  approveRegistration(id: string): Promise<string | null>;
  rejectRegistration(id: string, reason: string): Promise<void>;
}

const isUnauthorized = (e: unknown): boolean => e instanceof ApiFailure && e.status === 401;

// Answers to requests made before a sign-in or sign-out, or before a newer read, are dropped.
let session = 0;
let latestRead = 0;

export const useAdmin = create<AdminState>()((set, get) => {
  /** A 401: the session is gone. Explain it only when the user thought they were signed in. */
  const signedOut = () => {
    session++;
    set((s) => ({ status: 'out', overview: null, loadFailed: false, notice: s.status === 'in' ? ADMIN_SIGN_IN_AGAIN : s.notice }));
  };
  /** Runs a decision. Its answer is applied to the overview at once; the next read brings everything else. */
  const act = async (call: () => Promise<void>) => {
    try {
      await call();
    } catch (e) {
      if (isUnauthorized(e)) {
        signedOut();
        return;
      }
      throw e;
    }
  };

  return {
    status: 'unknown',
    overview: null,
    notice: null,
    loadFailed: false,
    clockOffsetMs: 0,

    refresh: async () => {
      const mySession = session;
      const myRead = ++latestRead;
      try {
        const overview = await adminOverview();
        if (mySession !== session || myRead !== latestRead) return;
        set({ status: 'in', overview, loadFailed: false, notice: null, clockOffsetMs: Date.parse(overview.serverNow) - Date.now() });
      } catch (e) {
        if (mySession !== session || myRead !== latestRead) return;
        if (isUnauthorized(e)) signedOut();
        else set({ loadFailed: true });
      }
    },

    login: async (username, password) => {
      await adminLogin(username, password);
      session++;
      set({ status: 'in', overview: null, notice: null, loadFailed: false });
      await get().refresh();
    },

    logout: async () => {
      try {
        await adminLogout();
      } catch (e) {
        // Only a 401 is safe to ignore (the session is already gone). Otherwise the cookie may still be valid.
        if (!isUnauthorized(e)) throw e;
      }
      session++;
      set({ status: 'out', overview: null, notice: null, loadFailed: false });
    },

    setCorrection: (id, status) => act(async () => {
      const mySession = session;
      const updated = await setCorrectionStatus(id, status);
      if (mySession !== session) return;
      latestRead++; // a read sent before this answer would undo it on screen
      set((s) => (s.overview
        ? { overview: { ...s.overview, corrections: s.overview.corrections.map((c) => (c.id === id ? updated : c)) } }
        : {}));
    }),

    setBooking: (id, status) => act(async () => {
      const mySession = session;
      const updated = await setBookingStatus(id, status);
      if (mySession !== session) return;
      latestRead++; // a read sent before this answer would undo it on screen
      set((s) => (s.overview
        ? { overview: { ...s.overview, bookings: s.overview.bookings.map((b) => (b.id === id ? updated : b)) } }
        : {}));
    }),

    approveRegistration: async (id) => {
      let stallId: string | null = null;
      await act(async () => {
        stallId = (await approveRegistration(id)).stallId;
      });
      // The new stall is in the overview only after a read; the editor needs it.
      if (stallId !== null) await get().refresh();
      return stallId;
    },

    rejectRegistration: (id, reason) => act(async () => {
      const mySession = session;
      const updated = await rejectRegistration(id, reason);
      if (mySession !== session) return;
      latestRead++;
      set((s) => (s.overview
        ? { overview: { ...s.overview, registrations: s.overview.registrations.map((r) => (r.id === id ? updated : r)) } }
        : {}));
    }),
  };
});

const CLOCK_TICK_MS = 30_000;

/** The service clock as the overview gave it: the demo instant when set, else device time corrected to the server. */
export function useAdminNow(): Date {
  const demoNow = useAdmin((s) => s.overview?.demoNow ?? null);
  const offset = useAdmin((s) => s.clockOffsetMs);
  const [deviceMs, setDeviceMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setDeviceMs(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(id);
  }, []);
  return useMemo(() => (demoNow === null ? new Date(deviceMs + offset) : new Date(demoNow)), [demoNow, deviceMs, offset]);
}

/** Whether the signed-in account is a manager (accounts, the tour, resetting the demo data). */
export const useIsManager = (): boolean => useAdmin((s) => s.overview?.role === 'manager');
