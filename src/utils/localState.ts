// Local browser wishlist persistence for guests before sign-in
const KEY_WISHLIST = 'hbt_wishlist_slugs';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getWishlistSlugs(): string[] {
  if (typeof window === 'undefined') return [];
  return safeParse<string[]>(localStorage.getItem(KEY_WISHLIST), []);
}

export function toggleWishlistSlug(slug: string): boolean {
  if (typeof window === 'undefined') return false;
  const list = getWishlistSlugs();
  const exists = list.includes(slug);
  const next = exists ? list.filter((s) => s !== slug) : [...list, slug];
  localStorage.setItem(KEY_WISHLIST, JSON.stringify(next));
  window.dispatchEvent(new Event('hbt-storage-change'));
  return !exists;
}
