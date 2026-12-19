import { get, type UseStore } from 'idb-keyval';
import { z } from 'zod';
import { schemaVersion } from '../data/schema';
import { scenarioSchema } from '../data/scenario';
import { challengeKeys } from '../data/game';
import { migrateTo2 } from './migrations/2';

export const storageKey = 'wastesim';
const stores = ['settings', 'scenarios', 'posterThumbs'] as const;
const recordKey = 'current';
const dbVersion = 1;
export const autosaveDelay = 280;

export const settingsSchema = z.object({
  language: z.enum(['zh', 'en']),
  currentId: z.string().optional(),
  badges: z.array(z.enum([challengeKeys[0], ...challengeKeys.slice(1)])).optional(),
}).strict();
export const fileSchema = z.object({
  app: z.literal('wastesim'),
  schemaVersion: z.literal(schemaVersion),
  exportedAt: z.string().datetime(),
  scenarios: z.array(scenarioSchema),
  settings: settingsSchema,
}).strict().superRefine((file, ctx) => {
  const ids = new Set(file.scenarios.map(scenario => scenario.id));
  if (ids.size !== file.scenarios.length) ctx.addIssue({ code: 'custom', message: 'Duplicate scenario ID', path: ['scenarios'] });
  if (file.settings.currentId && !ids.has(file.settings.currentId)) {
    ctx.addIssue({ code: 'custom', message: 'Current scenario does not exist', path: ['settings', 'currentId'] });
  }
});
export type Snapshot = z.infer<typeof fileSchema>;

export function parseSnapshot(data: unknown): Snapshot {
  if (data && typeof data === 'object' && 'schemaVersion' in data && data.schemaVersion === 1) {
    return fileSchema.parse(migrateTo2(data));
  }
  return fileSchema.parse(data);
}

let connection: Promise<IDBDatabase> | undefined;
function openDatabase() {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(storageKey, dbVersion);
    request.onupgradeneeded = () => {
      for (const name of stores) if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('IndexedDB upgrade blocked'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); connection = undefined; };
      resolve(db);
    };
  });
  return connection;
}

const snapshotStore: UseStore = async (mode, callback) => {
  const db = await openDatabase();
  return callback(db.transaction('scenarios', mode).objectStore('scenarios'));
};
export async function readSnapshot() {
  const raw = await get<unknown>(recordKey, snapshotStore);
  return raw === undefined ? undefined : parseSnapshot(raw);
}

export async function writeSnapshot(snapshot: Snapshot | null) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([...stores], 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    if (snapshot) {
      tx.objectStore('settings').put(snapshot.settings, recordKey);
      tx.objectStore('scenarios').put(snapshot, recordKey);
    } else {
      for (const name of stores) tx.objectStore(name).clear();
    }
  });
}

export function mirroredLanguage() {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) return settingsSchema.parse(JSON.parse(stored)).language;
  } catch {
    return undefined;
  }
}

export function mirror(snapshot: Snapshot | null) {
  if (snapshot) localStorage.setItem(storageKey, JSON.stringify(snapshot.settings));
  else localStorage.removeItem(storageKey);
}

