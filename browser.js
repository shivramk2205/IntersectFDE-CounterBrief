const storageKey = "counterbrief:workspace:v1";
let worker;
function request(path, input) {
  const snapshot = localStorage.getItem(storageKey) || "{}";
  return new Promise((resolve, reject) => {
    worker ??= new Worker("./worker.js");
    worker.onerror = () => {
      worker.terminate();
      worker = null;
      reject(Error("The local workspace failed to load. Refresh to retry."));
    };
    worker.onmessage = ({ data }) => {
      if (data.error) {
        if (path === "state") {
          worker.terminate();
          worker = null;
        }
        reject(Error(data.error));
        return;
      }
      try {
        const result = JSON.parse(data.result);
        if (result.snapshot !== snapshot)
          localStorage.setItem(storageKey, result.snapshot);
        resolve(result.response);
      } catch (e) {
        reject(e);
      }
    };
    worker.postMessage({ path, payload: JSON.stringify(input), snapshot });
  });
}
// Serialize requests, including across same-origin tabs when Web Locks is available.
let tail = Promise.resolve();
window.counterBriefPost = (path, input) => {
  const send = () => request(path, input);
  const pending = tail.then(() =>
    navigator.locks ? navigator.locks.request(storageKey, send) : send(),
  );
  tail = pending.catch(() => {});
  return pending;
};
import("./app.js");
