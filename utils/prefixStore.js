import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "prefix.json");

function load() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2));
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function save(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Lấy prefix tuỳ chỉnh của 1 nhóm/đoạn chat, null nếu chưa đặt
function getCustomPrefix(threadId) {
  const data = load();
  return data[threadId] || null;
}

function setCustomPrefix(threadId, prefix) {
  const data = load();
  data[threadId] = prefix;
  save(data);
}

function removeCustomPrefix(threadId) {
  const data = load();
  delete data[threadId];
  save(data);
}

export default { getCustomPrefix, setCustomPrefix, removeCustomPrefix };
