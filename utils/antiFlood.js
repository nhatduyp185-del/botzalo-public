import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "antiflood.json");

const DEFAULT_THRESHOLD = 5; // số tin tối đa
const DEFAULT_WINDOW_MS = 8 * 1000; // trong khoảng thời gian (ms)

// Lưu lịch sử thời điểm gửi tin của mỗi (groupId:uid) trong bộ nhớ
const messageLog = new Map();

function load() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2));
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function save(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function getConfig(groupId) {
  const data = load();
  if (!data[groupId]) {
    data[groupId] = { enabled: false, threshold: DEFAULT_THRESHOLD, windowMs: DEFAULT_WINDOW_MS };
    save(data);
  }
  return data[groupId];
}

function setEnabled(groupId, enabled) {
  const data = load();
  if (!data[groupId]) data[groupId] = getConfig(groupId);
  data[groupId].enabled = enabled;
  save(data);
}

function setThreshold(groupId, threshold) {
  const data = load();
  if (!data[groupId]) data[groupId] = getConfig(groupId);
  data[groupId].threshold = threshold;
  save(data);
}

/**
 * Ghi nhận 1 tin nhắn của uid trong groupId.
 * Trả về true nếu vượt ngưỡng (đang spam/flood).
 */
function recordMessage(groupId, uid) {
  const config = getConfig(groupId);
  if (!config.enabled) return false;

  const key = `${groupId}:${uid}`;
  const now = Date.now();
  const history = (messageLog.get(key) || []).filter((t) => now - t < config.windowMs);
  history.push(now);
  messageLog.set(key, history);

  return history.length >= config.threshold;
}

function resetUser(groupId, uid) {
  messageLog.delete(`${groupId}:${uid}`);
}

export default { getConfig, setEnabled, setThreshold, recordMessage, resetUser };
