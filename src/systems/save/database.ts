/** The little of IndexedDB this game needs: one store of keyed values. */

const DATABASE = 'the-infinite-elsewhere';
const STORE = 'saves';

const settle = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

let connection: Promise<IDBDatabase> | null = null;

function connect(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return connection;
}

export async function readValue(key: string): Promise<unknown> {
  const database = await connect();
  return settle(database.transaction(STORE, 'readonly').objectStore(STORE).get(key));
}

/** Every value whose key starts with `prefix`, in the order of their keys. */
export async function readValues(prefix: string): Promise<unknown[]> {
  const database = await connect();
  const range = IDBKeyRange.bound(prefix, prefix + '\uffff');
  return settle(database.transaction(STORE, 'readonly').objectStore(STORE).getAll(range));
}

export async function writeValue(key: string, value: unknown): Promise<void> {
  const database = await connect();
  await settle(database.transaction(STORE, 'readwrite').objectStore(STORE).put(value, key));
}

export async function deleteValue(key: string): Promise<void> {
  const database = await connect();
  await settle(database.transaction(STORE, 'readwrite').objectStore(STORE).delete(key));
}
