// Lưu trong bộ nhớ (không cần persist qua restart): key = msgId (dạng string) của tin
// bot đã gửi cho owner, value = { senderId, ts }
const relayMap = new Map();

const MAX_AGE_MS = 24 * 60 * 60 * 1000; // tự dọn sau 24h để tránh phình bộ nhớ

function prune() {
  const now = Date.now();
  for (const [key, value] of relayMap.entries()) {
    if (now - value.ts > MAX_AGE_MS) relayMap.delete(key);
  }
}

// Ghi nhận: tin nhắn gửi cho owner có msgId này -> tương ứng người gửi gốc senderId
function record(msgId, senderId) {
  if (msgId === undefined || msgId === null) return;
  prune();
  relayMap.set(String(msgId), { senderId, ts: Date.now() });
}

// Tìm người gửi gốc từ object "quote" trong tin nhắn owner vừa trả lời (Zalo tự gắn khi dùng tính năng Reply)
function lookupBySenderQuote(quote) {
  if (!quote) return null;

  const candidates = [quote.globalMsgId, quote.cliMsgId].filter((v) => v !== undefined && v !== null);

  for (const id of candidates) {
    const entry = relayMap.get(String(id));
    if (entry) return entry.senderId;
  }

  return null;
}

export default { record, lookupBySenderQuote };
