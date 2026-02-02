function computeEventState({ startTime, hasEnded }, now = new Date()) {
  if (hasEnded) return "ENDED";
  const start = startTime instanceof Date ? startTime : new Date(startTime);
  if (now <= start) return "NOT_STARTED";
  return "TAKING_PLACE";
}

module.exports = { computeEventState };
