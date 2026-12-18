/**
 * Photos of book work. The picture itself lives in IndexedDB (too big for localStorage);
 * the details about it (who, what, when, tutor's review) live in the store.
 * When Firebase arrives these upload to Storage and the tutor sees them from anywhere.
 */
import { useEffect, useState } from 'react';

const DB = 'wq_photos_v1';
const TABLE = 'photos';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(TABLE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePhotoBlob(id: string, blob: Blob): Promise<void> {
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(TABLE, 'readwrite');
    tx.objectStore(TABLE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPhotoBlob(id: string): Promise<Blob | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = db.transaction(TABLE).objectStore(TABLE).get(id);
    req.onsuccess = () => resolve(req.result as Blob | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function deletePhotoBlob(id: string): Promise<void> {
  const db = await open();
  await new Promise<void>((resolve) => {
    const tx = db.transaction(TABLE, 'readwrite');
    tx.objectStore(TABLE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

/** Shrink a camera photo (often 5 MB+) to about 1280px so many pages fit on the device. */
export async function shrinkPhoto(file: Blob, max = 1280, quality = 0.72): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', quality));
    return out ?? file;
  } catch {
    return file;
  }
}

/** An object URL for a saved photo (or '' while loading / if missing). */
export function usePhotoURL(id: string | undefined, path?: string): string {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let made = '';
    let live = true;
    if (!id) return;
    getPhotoBlob(id)
      .then(async (b) => {
        if (b && live) {
          made = URL.createObjectURL(b);
          setUrl(made);
        } else if (!b && path && live) {
          // Not on this device: fetch it from Firebase Storage.
          const [{ ref, getDownloadURL }, { storage }] = await Promise.all([import('firebase/storage'), import('./firebase')]);
          const u = await getDownloadURL(ref(await storage(), path));
          if (live) setUrl(u);
        }
      })
      .catch(() => {});
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id, path]);
  return url;
}
