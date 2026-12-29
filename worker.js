// Keep Python initialization and the route benchmark off the UI thread.
async function start() {
  importScripts("./runtime/pyodide.js");
  const root = new URL("./runtime/", self.location.href).href;
  const [python, bundle] = await Promise.all([
    loadPyodide({ indexURL: root, packages: ["sqlite3"] }),
    fetch("./counterbrief.zip").then((r) => {
      if (!r.ok) throw Error("Workspace download failed");
      return r.arrayBuffer();
    }),
  ]);
  python.unpackArchive(bundle, "zip");
  return python.runPython("from bridge import call\ncall");
}
let ready;
self.onmessage = async ({ data }) => {
  try {
    const call = await (ready ??= start());
    self.postMessage({ result: call(data.path, data.payload, data.snapshot) });
  } catch (e) {
    console.error(e);
    self.postMessage({ error: e.message.split("\n").filter(Boolean).pop() });
  }
};
