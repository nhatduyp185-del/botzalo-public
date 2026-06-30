import { isGroupAdmin } from "../../utils/groupHelper.js";
import prefixStore from "../../utils/prefixStore.js";

const DEFAULT_PREFIXES = ["/", "!"];

export default {
  name: "prefix",
  category: "Quản lý nhóm",
  adminOnly: true,
  description: "Đổi prefix lệnh cho nhóm này: !prefix <prefix muốn thay thành> (vd: !prefix #)",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    const allowed = await isGroupAdmin(api, threadId, senderId);
    if (!allowed) {
      return api.sendMessage("🚫 Bạn không có quyền dùng lệnh này (chỉ trưởng/phó nhóm).", threadId, type);
    }

    const newPrefix = args[0];

    if (!newPrefix) {
      const current = prefixStore.getCustomPrefix(threadId);
      return api.sendMessage(
        `📌 Prefix hiện tại: ${DEFAULT_PREFIXES.join(" hoặc ")}${current ? ` hoặc ${current}` : ""}\n\nCú pháp: !prefix <prefix mới> (vd: !prefix #)\nDùng "!prefix reset" để bỏ prefix tuỳ chỉnh.`,
        threadId,
        type
      );
    }

    if (newPrefix.toLowerCase() === "reset") {
      prefixStore.removeCustomPrefix(threadId);
      return api.sendMessage("✅ Đã bỏ prefix tuỳ chỉnh, chỉ còn dùng \"/\" hoặc \"!\".", threadId, type);
    }

    if (newPrefix.length > 3) {
      return api.sendMessage("⚠️ Prefix nên ngắn (tối đa 3 ký tự) để dễ gõ.", threadId, type);
    }

    if (DEFAULT_PREFIXES.includes(newPrefix)) {
      return api.sendMessage(`⚠️ Prefix "${newPrefix}" đã là prefix mặc định sẵn rồi.`, threadId, type);
    }

    prefixStore.setCustomPrefix(threadId, newPrefix);
    return api.sendMessage(
      `✅ Đã thêm prefix mới cho nhóm này: "${newPrefix}"\nVí dụ: ${newPrefix}ping\n\n(Prefix "/" và "!" mặc định vẫn dùng được, không bị mất)`,
      threadId,
      type
    );
  }
};
