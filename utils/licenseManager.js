import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, '../data/licenses.json');

// keysData: các key đã tạo nhưng có thể CHƯA kích hoạt (chưa gắn vào nhóm nào)
// activations: nhóm nào đang dùng key nào, hết hạn lúc nào
function load() {
  if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, JSON.stringify({ keys: {}, activations: {} }));
  try {
    return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  } catch {
    return { keys: {}, activations: {} };
  }
}

function save(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

function generateKey() {
  // Dạng: XXXX-XXXX-XXXX-XXXX, dễ đọc dễ gửi cho khách
  const raw = crypto.randomBytes(8).toString('hex').toUpperCase();
  return raw.match(/.{1,4}/g).join('-');
}

class LicenseManager {
  // tier: "basic" | "pro" ... ; days: số ngày license có hiệu lực kể từ lúc ACTIVATE (không phải lúc tạo)
  static createKey(tier, days) {
    const data = load();
    const key = generateKey();
    data.keys[key] = { tier, days, used: false, createdAt: Date.now() };
    save(data);
    return key;
  }

  // Khách dùng key này để kích hoạt cho 1 nhóm cụ thể
  static activate(groupId, key) {
    const data = load();
    const keyInfo = data.keys[key];

    if (!keyInfo) return { ok: false, error: "Key không tồn tại." };
    if (keyInfo.used) return { ok: false, error: "Key này đã được dùng rồi." };

    const expiresAt = Date.now() + keyInfo.days * 24 * 60 * 60 * 1000;

    keyInfo.used = true;
    keyInfo.usedByGroup = groupId;
    keyInfo.usedAt = Date.now();

    data.activations[groupId] = {
      tier: keyInfo.tier,
      expiresAt,
      key
    };

    save(data);
    return { ok: true, tier: keyInfo.tier, expiresAt };
  }

  // Gia hạn thêm ngày cho nhóm đã active (không cần key mới, do owner tự thao tác)
  static extend(groupId, days) {
    const data = load();
    if (!data.activations[groupId]) return false;

    const base = Math.max(data.activations[groupId].expiresAt, Date.now());
    data.activations[groupId].expiresAt = base + days * 24 * 60 * 60 * 1000;
    save(data);
    return true;
  }

  static getStatus(groupId) {
    const data = load();
    const info = data.activations[groupId];

    if (!info) return { active: false, tier: null, expiresAt: null, daysLeft: 0 };

    const daysLeft = Math.ceil((info.expiresAt - Date.now()) / (24 * 60 * 60 * 1000));
    return {
      active: info.expiresAt > Date.now(),
      tier: info.tier,
      expiresAt: info.expiresAt,
      daysLeft: Math.max(0, daysLeft)
    };
  }

  static revoke(groupId) {
    const data = load();
    if (!data.activations[groupId]) return false;
    delete data.activations[groupId];
    save(data);
    return true;
  }

  static listAll() {
    return load().activations;
  }
}

export default LicenseManager;
