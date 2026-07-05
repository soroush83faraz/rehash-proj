// Tracks in-app navigation depth so "back" controls can return to the ACTUAL
// previous page (router.back) instead of a hardcoded href, and fall back to a
// sensible href only when there is no in-app history (fresh load / deep link).
//
// Plain module state (no store lib needed) — it is process-global for the tab
// and survives soft navigations. NavigationTracker feeds it usePathname changes.

let visited = 0;
let last: string | null = null;

/** Called by NavigationTracker on every committed pathname. */
export function recordPath(path: string): void {
  if (path === last) return; // ignore re-renders / strict-mode double-fires for the same path
  last = path;
  visited += 1;
}

/**
 * True once the user has navigated at least once within the app this session,
 * i.e. router.back() will land on a real in-app page rather than leaving the app.
 */
export function hasInAppHistory(): boolean {
  return visited > 1;
}
