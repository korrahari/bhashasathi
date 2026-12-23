const fs = require("node:fs/promises");
const path = require("node:path");

const storeFile =
  process.env.DATA_FILE || path.join(__dirname, "../data/runtime.json");
let queue = Promise.resolve();

const emptyStore = () => ({
  users: [],
  feedback: [],
  categories: [],
  schemeOverrides: {},
  archivedSchemes: [],
});

async function loadStore() {
  try {
    return { ...emptyStore(), ...JSON.parse(await fs.readFile(storeFile, "utf8")) };
  } catch (error) {
    if (error.code === "ENOENT") return emptyStore();
    throw error;
  }
}

function withStore(callback, write) {
  const operation = queue.then(async () => {
    const data = await loadStore();
    const result = await callback(data);
    if (write) {
      await fs.mkdir(path.dirname(storeFile), { recursive: true });
      const tempFile = `${storeFile}.${process.pid}.tmp`;
      try {
        await fs.copyFile(storeFile, `${storeFile}.bak`);
        await fs.chmod(`${storeFile}.bak`, 0o600);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      await fs.writeFile(tempFile, JSON.stringify(data, null, 2), {
        mode: 0o600,
      });
      await fs.rename(tempFile, storeFile);
    }
    return result;
  });
  queue = operation.then(
    () => undefined,
    () => undefined
  );
  return operation;
}

module.exports = {
  readStore: (callback) => withStore(callback, false),
  updateStore: (callback) => withStore(callback, true),
};
