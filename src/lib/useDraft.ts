"use client";
import { useCallback, useEffect, useState } from "react";

/**
 * A form's values, kept in this tab's session storage while the form is unfinished: switching the
 * language or reloading the page doesn't lose what was typed. Gone when the tab closes or after sending.
 */
export function useDraft<T extends object>(key: string, empty: T) {
  const [first] = useState(empty);
  const [v, setV] = useState(first);
  useEffect(() => {
    let saved: Partial<T> | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(`draft:${key}`) ?? "null");
    } catch {}
    // What was typed before this ran wins over the stored draft.
    if (saved) void Promise.resolve().then(() => setV((cur) => (cur === first ? { ...first, ...saved } : cur)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per form
  }, [key]);
  const patch = useCallback(
    (p: Partial<T> | ((cur: T) => Partial<T>)) =>
      setV((cur) => {
        const next = { ...cur, ...(typeof p === "function" ? p(cur) : p) };
        try {
          sessionStorage.setItem(`draft:${key}`, JSON.stringify(next));
        } catch {}
        return next;
      }),
    [key],
  );
  const clear = useCallback(() => {
    try {
      sessionStorage.removeItem(`draft:${key}`);
    } catch {}
  }, [key]);
  return [v, patch, clear] as const;
}
