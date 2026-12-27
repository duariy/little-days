// Saves days in IndexedDB, a small database built into the browser. Nothing is uploaded.
// A day looks like: { id, date: '2026-12-26', stops: [{ type, place, note, photo, video }] }
// For a video stop, photo is a still from the video.

const database = new Promise((resolve, reject) => {
  // 'cafe-day' was this app's first name. Changing it here would hide days already saved.
  const request = indexedDB.open('cafe-day', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('days', { keyPath: 'id' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

// Runs one action, and finishes only once the browser has really stored the change.
async function useDays(mode, action) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('days', mode);
    const request = action(transaction.objectStore('days'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

const store = {
  all: () => useDays('readonly', days => days.getAll()),
  save: day => useDays('readwrite', days => days.put(day)),
  remove: id => useDays('readwrite', days => days.delete(id)),
};
