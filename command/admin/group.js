import permission from "../../utils/permission.js";

export default {
  name: "group",
  category: "Quản trị",
  adminOnly: true,
  description: "[Chỉ owner/bot admin] Điều khiển 1 nhóm từ xa: !group <id nhóm> <lệnh> [tham số]",

  async execute(api, message, args, commands) {
    const senderId = message.data?.uidFrom;
    const replyThreadId = message.threadId;
    const replyType = message.type;

    if (!permission.isBotManager(senderId)) {
      return api.sendMessage(
        "🚫 Chỉ owner/bot admin mới được dùng lệnh điều khiển nhóm từ xa.",
        replyThreadId,
        replyType
      );
    }

    const targetGroupId = args[0];
    const subCommandName = (args[1] || "").toLowerCase();

    if (!targetGroupId || !subCommandName) {
      return api.sendMessage(
        "⚠️ Cú pháp: !group <id nhóm> <lệnh> [tham số]\nVí dụ: !group 123456789 lock\nVí dụ: !group 123456789 manager kick @user",
        replyThreadId,
        replyType
      );
    }

    const subCommand = commands?.get(subCommandName);
    if (!subCommand) {
      return api.sendMessage(`⚠️ Không tìm thấy lệnh "${subCommandName}".`, replyThreadId, replyType);
    }

    // Bỏ id nhóm + tên lệnh con, giữ lại phần tham số còn lại cho lệnh con xử lý
    const subArgs = args.slice(2);

    // Tạo message giả lập như đang chạy NGAY TRONG nhóm đích (threadId/type đổi sang nhóm đó)
    // Giữ nguyên data gốc (content, mentions, uidFrom...) để các lệnh dùng @mention vẫn tính đúng vị trí ký tự
    const groupMessage = {
      ...message,
      threadId: targetGroupId,
      type: 1, // ThreadType.Group
      data: { ...message.data }
    };

    try {
      await subCommand.execute(api, groupMessage, subArgs, commands);
    } catch (err) {
      console.error(`❌ Lỗi khi chạy lệnh "${subCommandName}" trên nhóm ${targetGroupId} từ xa:`, err);
      await api.sendMessage(
        `❌ Lỗi khi thực hiện lệnh trên nhóm: ${err.message || err}`,
        replyThreadId,
        replyType
      );
    }
  }
};
