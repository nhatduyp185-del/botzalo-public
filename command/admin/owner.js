import permission from "../../utils/permission.js";

const HELP = `👑 LỆNH OWNER (chỉ chủ bot dùng được)

!owner add @user     - Cấp quyền bot admin cho thành viên (dùng được mọi lệnh, ở mọi nhóm)
!owner remove @user   - Gỡ quyền bot admin
!owner list           - Xem danh sách bot admin hiện tại`;

function getMentionedUid(message) {
  const mentions = message.data?.mentions;
  if (!Array.isArray(mentions) || mentions.length === 0) return null;
  return mentions[0].uid;
}

export default {
  name: "owner",
  category: "Quản trị",
  adminOnly: true,
  ownerOnly: true,
  description: "Quản lý người được phép dùng bot (chỉ chủ bot)",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    // Chỉ OWNER thật (cấu hình trong .env) mới được cấp/gỡ quyền, bot admin không tự cấp cho nhau được
    if (!permission.isOwner(senderId)) {
      return api.sendMessage("🚫 Chỉ chủ bot (owner) mới được dùng lệnh này.", threadId, type);
    }

    const sub = (args[0] || "").toLowerCase();

    if (sub === "list") {
      const list = permission.listBotAdmins();
      return api.sendMessage(
        `📋 Danh sách bot admin:\n${list.length ? list.join("\n") : "(chưa có ai)"}`,
        threadId,
        type
      );
    }

    if (sub === "add" || sub === "remove") {
      const uid = getMentionedUid(message);
      if (!uid) {
        return api.sendMessage("⚠️ Hãy @mention thành viên cần thao tác.", threadId, type);
      }

      if (sub === "add") {
        const ok = permission.addBotAdmin(uid);
        return api.sendMessage(
          ok ? "✅ Đã cấp quyền bot admin cho thành viên." : "⚠️ Thành viên này đã là bot admin rồi.",
          threadId,
          type
        );
      }

      const ok = permission.removeBotAdmin(uid);
      return api.sendMessage(
        ok ? "✅ Đã gỡ quyền bot admin." : "⚠️ Thành viên này không phải bot admin.",
        threadId,
        type
      );
    }

    return api.sendMessage(HELP, threadId, type);
  }
};
