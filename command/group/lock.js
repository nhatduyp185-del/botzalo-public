import { isGroupAdmin } from "../../utils/groupHelper.js";

export default {
  name: "lock",
  category: "Quản lý nhóm",
  adminOnly: true,
  description: "Khoá chat nhóm, chỉ trưởng/phó nhóm mới được nhắn",

  async execute(api, message) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    const allowed = await isGroupAdmin(api, threadId, senderId);
    if (!allowed) {
      return api.sendMessage("🚫 Bạn không có quyền dùng lệnh này (chỉ trưởng/phó nhóm).", threadId, type);
    }

    await api.updateGroupSettings({ lockSendMsg: true }, threadId);
    return api.sendMessage("🔒 Đã khoá chat nhóm. Chỉ trưởng/phó nhóm mới được nhắn tin.", threadId, type);
  }
};
