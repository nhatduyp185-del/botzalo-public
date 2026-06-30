// Zalo uid thường là chuỗi số dài (>= 5 chữ số)
const UID_PATTERN = /^\d{5,}$/;

/**
 * Lấy danh sách uid mục tiêu từ tin nhắn: ưu tiên @mention,
 * nếu không có mention thì tìm trong args các token là id (chuỗi số) hợp lệ.
 */
export function resolveTargets(message, args) {
  const mentions = message.data?.mentions || [];
  if (mentions.length > 0) {
    return mentions.map((m) => m.uid).filter(Boolean);
  }

  return (args || []).filter((a) => UID_PATTERN.test(a));
}

/**
 * Lấy 1 uid mục tiêu + phần nội dung còn lại sau mục tiêu (dùng cho warn/msg...).
 * - Nếu có @mention: nội dung là phần text sau đoạn mention trong tin nhắn gốc (giữ đúng vị trí ký tự).
 * - Nếu dùng id thô: nội dung là các từ còn lại trong args sau khi bỏ id.
 */
export function resolveTargetWithContent(message, args) {
  const mentions = message.data?.mentions || [];
  const rawText = message.data?.content;
  const fullText = typeof rawText === "string" ? rawText : "";

  if (mentions.length > 0) {
    const target = mentions[0];
    const content = fullText.slice(target.pos + target.len).trim();
    return { uid: target.uid, content };
  }

  const idIndex = (args || []).findIndex((a) => UID_PATTERN.test(a));
  if (idIndex === -1) return { uid: null, content: "" };

  const uid = args[idIndex];
  const content = args.slice(idIndex + 1).join(" ").trim();
  return { uid, content };
}

export default { resolveTargets, resolveTargetWithContent };
