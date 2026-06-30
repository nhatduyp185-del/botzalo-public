import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "antinuke.json");

const DEFAULT_THRESHOLD = 3; // số hành động nguy hiểm tối đa
const DEFAULT_WINDOW_MS = 30 * 1000; // trong khoảng thời gian (ms)

// Lưu tạm số lần hành động của mỗi (groupId:actorId) trong bộ nhớ, không cần ghi file liên tục
const actionLog = new Map();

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
    data[groupId] = {
      enabled: false,
      threshold: DEFAULT_THRESHOLD,
      windowMs: DEFAULT_WINDOW_MS
    };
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
 * Ghi nhận 1 hành động "nguy hiểm" (kick/ban/cấp quyền) của actorId trong groupId.
 * Trả về true nếu hành vi này đã vượt ngưỡng (nghi nuke nhóm).
 */
function recordAction(groupId, actorId) {
  const config = getConfig(groupId);
  if (!config.enabled) return false;

  const key = `${groupId}:${actorId}`;
  const now = Date.now();
  const history = (actionLog.get(key) || []).filter((t) => now - t < config.windowMs);
  history.push(now);
  actionLog.set(key, history);

  return history.length >= config.threshold;
}

function resetActor(groupId, actorId) {
  actionLog.delete(`${groupId}:${actorId}`);
}

export default { getConfig, setEnabled, setThreshold, recordAction, resetActor };
