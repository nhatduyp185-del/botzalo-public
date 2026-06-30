import { isGroupAdmin } from "../../utils/groupHelper.js";

export default {
  name: "join",
  category: "Quản lý nhóm",
  adminOnly: true,
  description: "Lấy link mời vào nhóm: !join <id nhóm> (bot sẽ gửi link cho bạn để tham gia)",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    const targetGroupId = args[0];
    if (!targetGroupId) {
      return api.sendMessage("⚠️ Cú pháp: !join <id nhóm>", threadId, type);
    }

    // Chỉ trưởng/phó nhóm của NHÓM ĐÓ (hoặc owner/bot admin) mới được lấy link mời
    const allowed = await isGroupAdmin(api, targetGroupId, senderId);
    if (!allowed) {
      return api.sendMessage(
        "🚫 Bạn không có quyền lấy link mời của nhóm này (chỉ trưởng/phó nhóm đó).",
        threadId,
        type
      );
    }

    try {
      const result = await api.enableGroupLink(targetGroupId);
      return api.sendMessage(
        `🔗 Link tham gia nhóm:\n${result.link}\n\nBấm vào link trên để tham gia nhóm.`,
        threadId,
        type
      );
    } catch (err) {
      console.error("❌ Không thể lấy link mời nhóm:", err);
      return api.sendMessage("❌ Không lấy được link mời (kiểm tra lại id nhóm hoặc quyền của bot).", threadId, type);
    }
  }
};
