import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "warns.json");

function load() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2));
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function save(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Tăng số lần warn, trả về tổng số warn hiện tại
function addWarn(groupId, uid) {
  const data = load();
  if (!data[groupId]) data[groupId] = {};
  data[groupId][uid] = (data[groupId][uid] || 0) + 1;
  save(data);
  return data[groupId][uid];
}

function getWarn(groupId, uid) {
  const data = load();
  return data[groupId]?.[uid] || 0;
}

function resetWarn(groupId, uid) {
  const data = load();
  if (data[groupId]) {
    delete data[groupId][uid];
    save(data);
  }
}

export default { addWarn, getWarn, resetWarn };
