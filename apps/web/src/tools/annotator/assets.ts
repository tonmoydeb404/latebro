import { useSyncExternalStore } from "react"

import { uid } from "./types"

export interface Asset {
  id: string
  name: string
  blob: Blob
  width: number
  height: number
  el: HTMLImageElement
}

const assets = new Map<string, Asset>()
let rev = 0
const subs = new Set<() => void>()

export const getAsset = (id: string) => assets.get(id)
export const allAssets = () => [...assets.values()]
export function useAssetsRev() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => rev,
    () => rev
  )
}

function decode(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob)
  const img = new Image()
  img.src = url
  return img
    .decode()
    .then(() => img)
    .catch(() => {
      URL.revokeObjectURL(url)
      throw new Error("This file is not an image the browser can read.")
    })
}

export async function addAsset(
  blob: Blob,
  name: string,
  id: string = uid()
): Promise<Asset> {
  const el = await decode(blob)
  const a: Asset = {
    id,
    name,
    blob,
    width: el.naturalWidth,
    height: el.naturalHeight,
    el,
  }
  assets.set(id, a)
  rev++
  subs.forEach((f) => f())
  return a
}

// ---- IndexedDB autosave -------------------------------------------------

const DB = "latebro-annotator"
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => {
      r.result.createObjectStore("kv")
      r.result.createObjectStore("assets")
    }
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}
const wrap = <T,>(req: IDBRequest<T>) =>
  new Promise<T>((res, rej) => {
    req.onsuccess = () => res(req.result)
    req.onerror = () => rej(req.error)
  })

const stored = new Set<string>()

export async function saveSession(data: unknown, usedIds: string[]) {
  try {
    const db = await open()
    const tx = db.transaction(["kv", "assets"], "readwrite")
    const kv = tx.objectStore("kv")
    const as = tx.objectStore("assets")
    for (const id of usedIds) {
      const a = assets.get(id)
      if (a && !stored.has(id)) {
        as.put({ id, name: a.name, blob: a.blob }, id)
        stored.add(id)
      }
    }
    kv.put(data, "session")
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res()
      tx.onerror = () => rej(tx.error)
    })
    db.close()
  } catch {
    // Private mode or quota: the session just isn't restored next time.
  }
}

export async function loadSession<T>(): Promise<T | null> {
  try {
    const db = await open()
    const data = (await wrap(
      db.transaction("kv").objectStore("kv").get("session")
    )) as T | undefined
    if (!data) {
      db.close()
      return null
    }
    const rows = (await wrap(
      db.transaction("assets").objectStore("assets").getAll()
    )) as { id: string; name: string; blob: Blob }[]
    db.close()
    for (const r of rows) {
      try {
        await addAsset(r.blob, r.name, r.id)
        stored.add(r.id)
      } catch {
        // skip unreadable asset
      }
    }
    return data
  } catch {
    return null
  }
}

export async function clearSession() {
  try {
    const db = await open()
    const tx = db.transaction(["kv", "assets"], "readwrite")
    tx.objectStore("kv").clear()
    tx.objectStore("assets").clear()
    stored.clear()
    await new Promise((r) => (tx.oncomplete = r))
    db.close()
  } catch {
    // ignore
  }
}
