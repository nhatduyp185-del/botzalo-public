import { isGroupAdmin } from "../../utils/groupHelper.js";
import { resolveTargetWithContent } from "../../utils/targetResolver.js";

export default {
  name: "msg",
  category: "Quản lý nhóm",
  adminOnly: true,
  description: "Bot nhắn riêng tới thành viên: !msg @mention <nội dung> hoặc !msg <id> <nội dung>",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    const allowed = await isGroupAdmin(api, threadId, senderId);
    if (!allowed) {
      return api.sendMessage("🚫 Bạn không có quyền dùng lệnh này (chỉ trưởng/phó nhóm).", threadId, type);
    }

    const { uid: targetUid, content } = resolveTargetWithContent(message, args);

    if (!targetUid) {
      return api.sendMessage("⚠️ Cú pháp: !msg @mention <nội dung> hoặc !msg <id> <nội dung>", threadId, type);
    }

    if (!content) {
      return api.sendMessage("⚠️ Hãy nhập nội dung muốn nhắn sau phần @mention/id.", threadId, type);
    }

    try {
      // ThreadType.User = 0 -> gửi tin nhắn riêng (DM) tới uid của người được mention
      await api.sendMessage(content, targetUid, 0);
      await api.sendMessage("✅ Đã gửi tin nhắn riêng tới thành viên.", threadId, type);
    } catch (err) {
      console.error("❌ Không thể nhắn riêng:", err);
      await api.sendMessage("❌ Gửi tin nhắn riêng thất bại (có thể người này chưa từng chat với bot).", threadId, type);
    }
  }
};

