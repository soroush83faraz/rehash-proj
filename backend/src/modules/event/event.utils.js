// Default event length when an event has no explicit endTime (legacy rows).
const DEFAULT_DURATION_MS = 3 * 60 * 60 * 1000; // 3h
// Hard cap on how long an event may run.
const MAX_DURATION_MS = 24 * 60 * 60 * 1000; // 24h
const MAX_DURATION_MIN = 24 * 60; // 1440

function computeEventState({ startTime, endTime, hasEnded }, now = new Date()) {
  if (hasEnded) return "ENDED";

  const start = startTime instanceof Date ? startTime : new Date(startTime);
  // endTime is set on create + backfilled; the fallback is only a null-safety net.
  const end =
    endTime != null
      ? endTime instanceof Date
        ? endTime
        : new Date(endTime)
      : new Date(start.getTime() + DEFAULT_DURATION_MS);

  if (now >= end) return "ENDED";
  if (now <= start) return "NOT_STARTED";
  return "TAKING_PLACE";
}

module.exports = {
  computeEventState,
  DEFAULT_DURATION_MS,
  MAX_DURATION_MS,
  MAX_DURATION_MIN,
};
