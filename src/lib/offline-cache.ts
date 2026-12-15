import type { ConversationSummary, Message, Profile } from "./chat";

export type OfflineRoom = {
  convo: { is_group: boolean; title: string | null; avatar_url: string | null };
  people: Profile[];
  messages: Message[];
  savedAt: string;
};
const DATABASE = "vibers-offline-reading-v1";
let epoch = 0;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("copies");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function offlineKey(userId: string, kind: string) { return `${userId}:${kind}`; }
export function recentOfflineMessages(messages: Message[]) { return messages.slice(-200); }

// The owner is checked in the SAME transaction as every read/write.
async function copies<T>(userId: string, kind: string, value?: T): Promise<T | null> {
  const generation = epoch;
  const db = await openDatabase();
  try {
    if (generation !== epoch) return null;
    const tx = db.transaction("copies", value === undefined ? "readonly" : "readwrite");
    const store = tx.objectStore("copies");
    const owner = await requestValue(store.get("owner"));
    if (owner !== userId) return null;
    if (value !== undefined) { store.put(value, offlineKey(userId, kind)); return value; }
    return (await requestValue(store.get(offlineKey(userId, kind))) as T | undefined) ?? null;
  } finally { db.close(); }
}

export async function setOfflineOwner(userId: string | null) {
  epoch++;
  const db = await openDatabase();
  try {
    const tx = db.transaction("copies", "readwrite");
    const store = tx.objectStore("copies");
    const owner = await requestValue(store.get("owner"));
    if (!userId || owner !== userId) store.clear();
    if (userId) store.put(userId, "owner");
    await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); });
  } finally { db.close(); }
}

export function readOfflineList(userId: string) { return copies<ConversationSummary[]>(userId, "list"); }
export function readOfflineRoom(userId: string, roomId: string) { return copies<OfflineRoom>(userId, `room:${roomId}`); }
export async function saveOfflineList(userId: string, list: ConversationSummary[]) {
  await copies(userId, "list", list.slice(0, 50));
}
export async function saveOfflineRoom(userId: string, roomId: string, room: OfflineRoom) {
  await copies(userId, `room:${roomId}`, { ...room, messages: recentOfflineMessages(room.messages) });
}