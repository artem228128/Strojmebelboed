"use client";
import { useSyncExternalStore } from "react";

export interface Me { id: string; name: string; email: string; phone: string | null; role: string; staff: boolean }
type Snap = { loaded: boolean; user: Me | null };

// One /api/me request per page load, shared by every component that asks.
let snap: Snap = { loaded: false, user: null };
const subs = new Set<() => void>();
let inflight: Promise<void> | null = null;

function load() {
  inflight ??= fetch("/api/me", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : { user: null }))
    .catch(() => ({ user: null }))
    .then((d: { user: Me | null }) => {
      snap = { loaded: true, user: d.user };
      subs.forEach((f) => f());
    });
  return inflight;
}

/** Re-check the session (after login, logout or a 401). */
export function refreshMe() {
  inflight = null;
  return load();
}

const SERVER: Snap = { loaded: false, user: null };
export function useMe() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      void load();
      return () => subs.delete(cb);
    },
    () => snap,
    () => SERVER,
  );
}
