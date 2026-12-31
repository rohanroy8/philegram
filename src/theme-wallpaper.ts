import type { TextKey } from "./locales/en";
import { InterfaceError } from "./interface-error";
const databaseName = "philegram-wallpapers";
const storeName = "accounts";
export const maxWallpaperBytes = 5 * 1024 * 1024;
export const allowedWallpaperTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateWallpaperFile(file: { type: string; size: number }): TextKey | undefined {
  if (!allowedWallpaperTypes.has(file.type)) {
    return "chooseAJpegPngOrWebpImage";
  }
  if (file.size <= 0 || file.size > maxWallpaperBytes) {
    return "chooseAnImageSmallerThan5Mb";
  }
  return undefined;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) {
        request.result.createObjectStore(storeName);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new InterfaceError("couldnTOpenWallpaperStorage"));
  });
}

export async function readWallpaper(accountId: string): Promise<Blob | undefined> {
  if (!accountId || typeof indexedDB === "undefined") return undefined;
  const db = await openDatabase();
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(accountId);
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : undefined);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function saveWallpaper(accountId: string, file: File): Promise<void> {
  const error = validateWallpaperFile(file);
  if (error) throw new InterfaceError(error);
  const previewUrl = URL.createObjectURL(file);
  try {
    const preview = new Image();
    preview.src = previewUrl;
    await preview.decode();
  } catch {
    throw new InterfaceError("couldnTReadThisImage");
  } finally {
    URL.revokeObjectURL(previewUrl);
  }
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(file, accountId);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new InterfaceError("couldnTSaveThisWallpaper"));
    });
  } finally {
    db.close();
  }
}

export async function deleteWallpaper(accountId: string): Promise<void> {
  if (!accountId || typeof indexedDB === "undefined") return;
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(accountId);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new InterfaceError("couldnTRemoveThisWallpaper"));
    });
  } finally {
    db.close();
  }
}
