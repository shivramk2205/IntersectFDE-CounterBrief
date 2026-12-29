// Only confirmed submissions are queued. Keep the original request key on every retry.
let opening;
function database() {
  if (!opening)
    opening = new Promise((resolve, reject) => {
      const r = indexedDB.open("counterbrief-field", 1);
      r.onupgradeneeded = () =>
        r.result.createObjectStore("pending", { keyPath: "request" });
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  return opening;
}
async function store(operation) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("pending", "readwrite");
    const request = operation(tx.objectStore("pending"));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}
export const pending = () => store((s) => s.getAll());
export const queue = (visit) => store((s) => s.put(visit));
export const remove = (id) => store((s) => s.delete(id));
