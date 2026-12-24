// A tiny key-value store on IndexedDB. Falls back to memory where IndexedDB is blocked.
const mem = new Map<string, unknown>()
let dbp: Promise<IDBDatabase | null> | null = null

function open(): Promise<IDBDatabase | null> {
  if (dbp) return dbp
  dbp = new Promise((res) => {
    try {
      const req = indexedDB.open('websol-studio', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('kv')
      req.onsuccess = () => res(req.result)
      req.onerror = () => res(null)
      req.onblocked = () => res(null)
    } catch {
      res(null)
    }
  })
  return dbp
}

export async function dbGet<T>(key: string): Promise<T | undefined> {
  const db = await open()
  if (!db) return mem.get(key) as T | undefined
  return new Promise((res) => {
    try {
      const r = db.transaction('kv').objectStore('kv').get(key)
      r.onsuccess = () => res(r.result as T | undefined)
      r.onerror = () => res(undefined)
    } catch {
      res(undefined)
    }
  })
}

export async function dbSet(key: string, value: unknown): Promise<void> {
  const db = await open()
  if (!db) {
    mem.set(key, value)
    return
  }
  return new Promise((res) => {
    try {
      const tx = db.transaction('kv', 'readwrite')
      tx.objectStore('kv').put(value, key)
      tx.oncomplete = () => res()
      tx.onerror = () => res()
    } catch {
      res()
    }
  })
}
