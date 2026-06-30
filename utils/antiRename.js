import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, '../data/antirename.json');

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

function getConfig(groupId) {
  const data = load();
  if (!data[groupId]) {
    data[groupId] = { enabled: false, savedName: null, savedAvatar: null };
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

// Lưu lại tên/avatar HIỆN TẠI làm "bản gốc" để khôi phục khi bị đổi trái phép
function setBaseline(groupId, name, avatar) {
  const data = load();
  if (!data[groupId]) data[groupId] = getConfig(groupId);
  data[groupId].savedName = name;
  data[groupId].savedAvatar = avatar;
  save(data);
}

export default { getConfig, setEnabled, setBaseline };
