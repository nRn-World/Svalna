const DB_NAME = 'svalna-local';
const STORE = 'state';
const STATE_KEY = 'main';

export function openDB() {
  return new Promise((res, rej) => {
    const q = indexedDB.open(DB_NAME, 1);
    q.onupgradeneeded = () => q.result.createObjectStore(STORE);
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}

export async function readState() {
  const db = await openDB();
  return new Promise(res => {
    const q = db.transaction(STORE).objectStore(STORE).get(STATE_KEY);
    q.onsuccess = () => res(q.result);
    q.onerror = () => res(null);
  });
}

export async function writeState(state) {
  const db = await openDB();
  await new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(state, STATE_KEY);
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error);
  });
}

export function resizeImage(file, max = 560) {
  return new Promise((res, rej) => {
    if (!file?.type?.startsWith('image/')) return rej(new Error('Not an image'));
    const rd = new FileReader();
    rd.onerror = rej;
    rd.onload = () => {
      const im = new Image();
      im.onerror = rej;
      im.onload = () => {
        const scale = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * scale);
        c.height = Math.round(im.height * scale);
        const ctx = c.getContext('2d');
        if (!ctx) return rej(new Error('Canvas unavailable'));
        ctx.drawImage(im, 0, 0, c.width, c.height);
        // Prefer WebP for ~40-60% smaller payloads in IndexedDB and Firestore; fallback to JPEG
        const webp = c.toDataURL('image/webp', 0.74);
        if (webp.startsWith('data:image/webp')) res(webp);
        else res(c.toDataURL('image/jpeg', 0.74));
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  });
}

export const canonicalFp = item => JSON.stringify(
  Object.fromEntries(
    Object.entries(item)
      .filter(([k]) => k !== 'photo')
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
  )
);

export function mergeActivity(a, b) {
  const map = new Map();
  [...(a || []), ...(b || [])].forEach(x => {
    if (x && x.id && !map.has(x.id)) map.set(x.id, x);
  });
  return [...map.values()].sort((x, y) => (y.t || 0) - (x.t || 0)).slice(0, 100);
}

export function mergeMeals(a, b) {
  const map = new Map();
  [...(a || []), ...(b || [])].forEach(x => {
    if (x && x.id && !map.has(x.id)) map.set(x.id, x);
  });
  return [...map.values()].sort((x, y) => String(x.date).localeCompare(String(y.date))).slice(0, 80);
}

/**
 * Conflict-free shopping list merge using per-item updatedAt timestamps + dirty/tombstone tracking.
 */
export function mergeShoppingList(local = [], remote = [], dirtyShop = {}, deletedShop = {}) {
  if (!Array.isArray(remote)) return Array.isArray(local) ? local : [];
  if (!Array.isArray(local)) return remote;

  const localById = new Map(local.map(x => [x.id, x]));
  const seen = new Set();
  const merged = [];

  for (const r of remote) {
    if (!r || !r.id) continue;
    seen.add(r.id);
    const delAt = deletedShop[r.id];
    if (delAt && delAt >= (r.updatedAt || 0)) {
      continue;
    }
    const l = localById.get(r.id);
    if (!l) {
      merged.push(r);
      continue;
    }
    if (dirtyShop[r.id] || (l.updatedAt || 0) > (r.updatedAt || 0)) {
      merged.push(l);
    } else {
      merged.push(r);
    }
  }

  for (const l of local) {
    if (!l || !l.id || seen.has(l.id)) continue;
    // Keep local items created offline / not yet synced
    if (dirtyShop[l.id] || !remote.length || (l.updatedAt || 0) > 0) {
      if (dirtyShop[l.id]) merged.push(l);
    }
  }

  return merged;
}
