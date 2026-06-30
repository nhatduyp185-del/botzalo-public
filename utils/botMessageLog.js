import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, '../data/bot_message_log.json');

const MAX_PER_GROUP = 100;

function load() {
  if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, JSON.stringify({}));
  try {
    return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  } catch {
    return {};
  }
}

function save(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

function record(groupId, msgId, cliMsgId, uidFrom) {
  if (!groupId) return;
  const data = load();
  if (!data[groupId]) data[groupId] = [];

  data[groupId].push({ msgId, cliMsgId, uidFrom, ts: Date.now() });
  if (data[groupId].length > MAX_PER_GROUP) data[groupId].shift();

  save(data);
}

// Lấy ra N tin gần nhất và xoá khỏi log (để !del không xoá trùng lần sau)
function takeLast(groupId, count) {
  const data = load();
  const arr = data[groupId] || [];
  const taken = arr.slice(-count);
  data[groupId] = arr.slice(0, Math.max(0, arr.length - count));
  save(data);
  return taken;
}

function size(groupId) {
  const data = load();
  return (data[groupId] || []).length;
}

export default { record, takeLast, size };

