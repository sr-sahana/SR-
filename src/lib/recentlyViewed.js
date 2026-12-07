const RECENTLY_VIEWED_KEY = 'sr_clothing_recently_viewed';
const MAX_RECENT = 12;

export function getRecentlyViewedIds() {
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(productId) {
  if (!productId) return;
  try {
    const current = getRecentlyViewedIds().filter((id) => id !== productId);
    const updated = [productId, ...current].slice(0, MAX_RECENT);
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}
