import { useEffect, useMemo } from "react";

function hasSeen(storageKey: string) {
  try {
    return localStorage.getItem(storageKey) !== null;
  } catch {
    return false;
  }
}

/**
 * Whether a guided tour should run: only the first time this user reaches it.
 *
 * The tour is recorded as seen as soon as it starts, so closing it early,
 * pressing Escape or leaving the page all count; it never comes back. (It
 * used to be recorded only on the last step's button, so a skipped tour
 * reappeared on every visit.) The decision is made once per user, so
 * recording it doesn't switch the tour off mid-way.
 *
 * @param storageKey per-user key, e.g. `tour-itinerary-complete-${user.id}`
 * @param userKnown false until the current user has loaded
 */
export function useFirstTimeTour(storageKey: string, userKnown: boolean) {
  const run = useMemo(
    () => userKnown && !hasSeen(storageKey),
    [userKnown, storageKey],
  );

  useEffect(() => {
    if (!run) return;
    try {
      localStorage.setItem(storageKey, "true");
    } catch {
      // Storage blocked: the tour may show again next visit.
    }
  }, [run, storageKey]);

  return run;
}
