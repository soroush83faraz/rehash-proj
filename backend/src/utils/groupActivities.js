function groupActivitiesLikeActivitiesEndpoint(activities) {
  const grouped = (activities || []).reduce((acc, item) => {
    if (!item) return acc;

    const { type, ...rest } = item;
    if (!type) return acc;

    if (!acc[type]) acc[type] = [];
    acc[type].push(rest);
    return acc;
  }, {});

  // optional: stable ordering by name
  for (const key of Object.keys(grouped)) {
    grouped[key].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }

  return grouped;
}

module.exports = { groupActivitiesLikeActivitiesEndpoint };
