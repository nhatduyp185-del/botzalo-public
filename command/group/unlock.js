import { isGroupAdmin } from "../../utils/groupHelper.js";

export default {
  name: "unlock",
  category: "Quản lý nhóm",
  adminOnly: true,
  description: "Mở khoá chat nhóm, cho phép mọi người nhắn lại",

  async execute(api, message) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    const allowed = await isGroupAdmin(api, threadId, senderId);
    if (!allowed) {
      return api.sendMessage("🚫 Bạn không có quyền dùng lệnh này (chỉ trưởng/phó nhóm).", threadId, type);
    }

    await api.updateGroupSettings({ lockSendMsg: false }, threadId);
    return api.sendMessage("🔓 Đã mở khoá chat nhóm. Mọi người có thể nhắn tin lại.", threadId, type);
  }
};
