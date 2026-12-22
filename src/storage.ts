import type { Session } from './core';
let connection: Promise<IDBDatabase> | undefined;
function database() {
    return connection ??= new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('buabui-private-notebook', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('sessions', { keyPath: 'id' });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => { connection = undefined; reject(request.error); };
        request.onblocked = () => reject(new Error('请关闭其他跋桮页面后重试'));
    });
}
export async function sessions(): Promise<Session[]> {
    const db = await database();
    return new Promise((resolve, reject) => { const tx = db.transaction('sessions', 'readonly'); const r = tx.objectStore('sessions').getAll(); r.onsuccess = () => resolve((r.result as Session[]).sort((a, b) => b.startedAt.localeCompare(a.startedAt))); r.onerror = () => reject(r.error); });
}
export async function putSession(session: Session): Promise<void> {
    const db = await database();
    return new Promise((resolve, reject) => { const tx = db.transaction('sessions', 'readwrite'); tx.objectStore('sessions').put(session); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); });
}
export async function removeSession(id?: string): Promise<void> {
    const db = await database();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('sessions', 'readwrite'), store = tx.objectStore('sessions');
        if (id)
            store.delete(id);
        else
            store.clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}
export function download(content: string | Blob, name: string, type = 'application/json') {
    const blob = typeof content === 'string' ? new Blob([content], { type }) : content;
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
