import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "permissions.json");

// Danh sách chủ bot (owner) lấy từ .env, cách nhau bởi dấu phẩy
// Ví dụ trong .env: BOT_OWNER_IDS=123456,789012
function getOwnerIds() {
  return (process.env.BOT_OWNER_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

function load() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ botAdmins: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function save(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Owner: cấu hình cứng trong .env, quyền cao nhất, không ai gỡ được trừ khi sửa .env
function isOwner(uid) {
  return getOwnerIds().includes(String(uid));
}

// Lấy owner chính (uid đầu tiên trong BOT_OWNER_IDS) - dùng để chuyển tiếp tin nhắn riêng
function getPrimaryOwner() {
  return getOwnerIds()[0] || null;
}

// Bot admin: do owner cấp thêm, có quyền như owner trừ việc cấp/gỡ quyền cho người khác
function isBotAdmin(uid) {
  const data = load();
  return data.botAdmins.includes(String(uid));
}

// Có quyền quản trị bot ở mọi nơi (owner hoặc bot admin)
function isBotManager(uid) {
  return isOwner(uid) || isBotAdmin(uid);
}

function addBotAdmin(uid) {
  const data = load();
  if (!data.botAdmins.includes(String(uid))) {
    data.botAdmins.push(String(uid));
    save(data);
    return true;
  }
  return false;
}

function removeBotAdmin(uid) {
  const data = load();
  const before = data.botAdmins.length;
  data.botAdmins = data.botAdmins.filter((id) => id !== String(uid));
  save(data);
  return data.botAdmins.length !== before;
}

function listBotAdmins() {
  return load().botAdmins;
}

export default {
  isOwner,
  getPrimaryOwner,
  isBotAdmin,
  isBotManager,
  addBotAdmin,
  removeBotAdmin,
  listBotAdmins
};
