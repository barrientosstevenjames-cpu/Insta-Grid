
const DB_NAME = 'instagrid-local-history';
const STORE_NAME = 'batches';
const DB_VERSION = 1;
const HISTORY_LIMIT = 10;

function openHistoryDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('Browser history storage is not available.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(mode, operation) {
  const database = await openHistoryDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const request = operation(store);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => database.close();
  });
}

export async function getHistory() {
  const batches = await withStore('readonly', (store) => store.getAll());
  return batches.sort((a, b) => b.createdAt - a.createdAt).slice(0, HISTORY_LIMIT);
}

export async function saveHistoryBatch(batch) {
  await withStore('readwrite', (store) => store.put(batch));

  const batches = await getHistory();
  const database = await openHistoryDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    store.openCursor(null, 'prev').onsuccess = (event) => {
      const cursor = event.target.result;
      if (!cursor) return;
      if (!batches.some((item) => item.id === cursor.value.id)) {
        cursor.delete();
      }
      cursor.continue();
    };
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function deleteHistoryBatch(id) {
  await withStore('readwrite', (store) => store.delete(id));
}

export async function clearHistory() {
  await withStore('readwrite', (store) => store.clear());
}

export function restoreHistoryFile(batch) {
  if (!(batch.originalBlob instanceof Blob)) {
    throw new Error('The saved original image is no longer available.');
  }
  return new File([batch.originalBlob], batch.originalName, {
    type: batch.originalBlob.type,
  });
}

