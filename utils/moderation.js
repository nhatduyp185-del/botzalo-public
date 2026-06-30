import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "moderation.json");

const DEFAULT_BAD_WORDS = ["dm", "vcl", "đm", "clm", "đcm", "cmm"];

function load() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function save(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function getGroupConfig(groupId) {
  const data = load();
  if (!data[groupId]) {
    data[groupId] = {
      filterEnabled: false,
      filterMode: "keyword", // "keyword" hoặc "ai"
      filterLink: true,
      badWords: [...DEFAULT_BAD_WORDS],
      antiLinkEnabled: false,
      linkWhitelist: [], // các domain được phép gửi, ví dụ "youtube.com"
      antiStickerEnabled: false,
      antiImageEnabled: false
    };
    save(data);
  }
  // Đảm bảo nhóm cũ (tạo trước khi có các field mới) vẫn hoạt động được
  let changed = false;
  if (!data[groupId].filterMode) {
    data[groupId].filterMode = "keyword";
    changed = true;
  }
  if (data[groupId].antiLinkEnabled === undefined) {
    data[groupId].antiLinkEnabled = false;
    changed = true;
  }
  if (!Array.isArray(data[groupId].linkWhitelist)) {
    data[groupId].linkWhitelist = [];
    changed = true;
  }
  if (data[groupId].antiStickerEnabled === undefined) {
    data[groupId].antiStickerEnabled = false;
    changed = true;
  }
  if (data[groupId].antiImageEnabled === undefined) {
    data[groupId].antiImageEnabled = false;
    changed = true;
  }
  if (changed) save(data);
  return data[groupId];
}

function setAntiSticker(groupId, enabled) {
  const data = load();
  if (!data[groupId]) data[groupId] = getGroupConfig(groupId);
  data[groupId].antiStickerEnabled = enabled;
  save(data);
}

function setAntiImage(groupId, enabled) {
  const data = load();
  if (!data[groupId]) data[groupId] = getGroupConfig(groupId);
  data[groupId].antiImageEnabled = enabled;
  save(data);
}

// Kiểm tra 1 tin nhắn (theo msgType) có bị chặn vì là sticker/ảnh không
function checkMediaViolation(groupId, msgType) {
  const config = getGroupConfig(groupId);
  if (config.antiStickerEnabled && msgType === "chat.sticker") {
    return "gửi sticker khi nhóm đang chặn sticker";
  }
  if (config.antiImageEnabled && msgType === "chat.photo") {
    return "gửi ảnh khi nhóm đang chặn ảnh";
  }
  return null;
}

function setAntiLink(groupId, enabled) {
  const data = load();
  if (!data[groupId]) data[groupId] = getGroupConfig(groupId);
  data[groupId].antiLinkEnabled = enabled;
  save(data);
}

function addLinkWhitelist(groupId, domain) {
  const data = load();
  if (!data[groupId]) data[groupId] = getGroupConfig(groupId);
  const d = domain.toLowerCase().trim();
  if (!data[groupId].linkWhitelist.includes(d)) {
    data[groupId].linkWhitelist.push(d);
    save(data);
  }
}

function removeLinkWhitelist(groupId, domain) {
  const data = load();
  if (!data[groupId]) return;
  const d = domain.toLowerCase().trim();
  data[groupId].linkWhitelist = data[groupId].linkWhitelist.filter((x) => x !== d);
  save(data);
}

const LINK_REGEX = /(https?:\/\/|www\.)\S+/i;

// Kiểm tra 1 đoạn text có chứa link không (không có ngoại lệ, hễ bật là chặn hết)
function checkAntiLink(groupId, text) {
  if (!text || typeof text !== "string") return null;
  const config = getGroupConfig(groupId);
  if (!config.antiLinkEnabled) return null;

  if (LINK_REGEX.test(text)) {
    return "gửi link trong nhóm";
  }

  return null;
}

function setFilter(groupId, enabled) {
  const data = load();
  if (!data[groupId]) data[groupId] = getGroupConfig(groupId);
  data[groupId].filterEnabled = enabled;
  save(data);
}

function setFilterMode(groupId, mode) {
  const data = load();
  if (!data[groupId]) data[groupId] = getGroupConfig(groupId);
  data[groupId].filterMode = mode === "ai" ? "ai" : "keyword";
  save(data);
}

function addBadWord(groupId, word) {
  const data = load();
  if (!data[groupId]) data[groupId] = getGroupConfig(groupId);
  if (!data[groupId].badWords.includes(word)) {
    data[groupId].badWords.push(word);
    save(data);
  }
}

function removeBadWord(groupId, word) {
  const data = load();
  if (!data[groupId]) return;
  data[groupId].badWords = data[groupId].badWords.filter((w) => w !== word);
  save(data);
}

// Kiểm tra nội dung tin nhắn có vi phạm không (từ cấm hoặc link khi đang bật filterLink)
function checkViolation(groupId, text) {
  if (!text || typeof text !== "string") return null;
  const config = getGroupConfig(groupId);
  if (!config.filterEnabled) return null;

  const lower = text.toLowerCase();

  for (const word of config.badWords) {
    if (lower.includes(word.toLowerCase())) {
      return `chứa từ cấm "${word}"`;
    }
  }

  if (config.filterLink && /(https?:\/\/|www\.)\S+/i.test(text)) {
    return "chứa đường link";
  }

  return null;
}

export default {
  getGroupConfig,
  setFilter,
  setFilterMode,
  addBadWord,
  removeBadWord,
  checkViolation,
  setAntiLink,
  addLinkWhitelist,
  removeLinkWhitelist,
  checkAntiLink,
  setAntiSticker,
  setAntiImage,
  checkMediaViolation
};
