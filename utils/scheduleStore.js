import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, '../data/schedules.json');

function load() {
  if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, JSON.stringify([]));
  try {
    return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  } catch {
    return [];
  }
}

function save(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

class ScheduleStore {
  // time dạng "HH:mm" (24h), ví dụ "08:00"
  static add(groupId, time, content, tagAll) {
    const data = load();
    const item = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      groupId,
      time,
      content,
      tagAll: !!tagAll,
      lastSentDate: null // "YYYY-MM-DD" của lần gửi gần nhất, để tránh gửi lại trong cùng 1 ngày
    };
    data.push(item);
    save(data);
    return item;
  }

  static list(groupId) {
    return load().filter((s) => s.groupId === groupId);
  }

  static remove(groupId, id) {
    const data = load();
    const next = data.filter((s) => !(s.groupId === groupId && s.id === id));
    const removed = next.length !== data.length;
    save(next);
    return removed;
  }

  static getAll() {
    return load();
  }

  static markSent(id, dateStr) {
    const data = load();
    const item = data.find((s) => s.id === id);
    if (item) {
      item.lastSentDate = dateStr;
      save(data);
    }
  }
}

export default ScheduleStore;
