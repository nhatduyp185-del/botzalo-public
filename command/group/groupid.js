export default {
  name: "groupid",
  category: "Quản lý nhóm",
  description: "Lấy ID của nhóm hiện tại (dùng cho lệnh !group <id> <lệnh>)",

  async execute(api, message) {
    const threadId = message.threadId;
    const type = message.type;

    if (type !== 1) {
      return api.sendMessage("⚠️ Lệnh này chỉ dùng được trong nhóm, không dùng được trong chat riêng.", threadId, type);
    }

    return api.sendMessage(`🆔 ID của nhóm này là:\n${threadId}`, threadId, type);
  }
};
