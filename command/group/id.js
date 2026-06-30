export default {
  name: "id",
  category: "Quản lý nhóm",
  description: "Lấy ID (uid) của thành viên: !id @mention (không mention sẽ lấy ID của bạn)",

  async execute(api, message) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    const mentions = message.data?.mentions || [];

    if (mentions.length === 0) {
      return api.sendMessage(`🆔 ID của bạn là: ${senderId}`, threadId, type);
    }

    const lines = mentions.map((m, i) => `${i + 1}. ${m.uid}`).join("\n");
    return api.sendMessage(`🆔 ID thành viên được mention:\n${lines}`, threadId, type);
  }
};
