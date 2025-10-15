export function calculateNewStreak(lastActiveDateStr, now = new Date()) {
  if (!lastActiveDateStr) return { streak: 1, lastActive: toDateStr(now) };
  const last = new Date(lastActiveDateStr + 'T00:00:00');
  const today = new Date(toDateStr(now) + 'T00:00:00');
  const diffDays = Math.round((today - last) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) {
    // already active today; keep streak unchanged
    return { streak: null, lastActive: toDateStr(now) };
  }
  if (diffDays === 1) {
    // consecutive day
    return { streak: 'increment', lastActive: toDateStr(now) };
  }
  // reset
  return { streak: 1, lastActive: toDateStr(now) };
}

export function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}