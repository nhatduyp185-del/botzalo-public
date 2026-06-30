import { getGroup } from "../../utils/groupHelper.js";
import moderation from "../../utils/moderation.js";
import antiNuke from "../../utils/antiNuke.js";
import antiFlood from "../../utils/antiFlood.js";
import prefixStore from "../../utils/prefixStore.js";

function onOff(value) {
  return value ? "🟢 ON" : "🔴 OFF";
}

export default {
  name: "groupinfo",
  category: "Quản lý nhóm",
  description: "Xem thông tin nhóm: số thành viên + lệnh nào đang bật/tắt",

  async execute(api, message) {
    const threadId = message.threadId;
    const type = message.type;

    if (type !== 1) {
      return api.sendMessage("⚠️ Lệnh này chỉ dùng được trong nhóm.", threadId, type);
    }

    try {
      const group = await getGroup(api, threadId);
      if (!group) {
        return api.sendMessage("❌ Không lấy được thông tin nhóm.", threadId, type);
      }

      const mod = moderation.getGroupConfig(threadId);
      const nuke = antiNuke.getConfig(threadId);
      const flood = antiFlood.getConfig(threadId);
      const customPrefix = prefixStore.getCustomPrefix(threadId);
      const s = group.setting || {};

      const info = `📋 THÔNG TIN NHÓM: ${group.name}

👥 Thành viên: ${group.totalMember}/${group.maxMember || "?"}
👑 Số phó nhóm: ${(group.adminIds || []).length}
🆔 ID nhóm: ${threadId}
🔣 Prefix: / hoặc !${customPrefix ? ` hoặc ${customPrefix}` : ""}

⚙️ CÀI ĐẶT NHÓM (Zalo)
🔒 Khoá chat (chỉ admin chat): ${onOff(s.lockSendMsg)}
✅ Duyệt thành viên khi vào: ${onOff(s.joinAppr)}
📜 Xem lịch sử chat khi mới vào: ${onOff(s.enableMsgHistory)}

🛡️ KIỂM DUYỆT (bot quản lý)
Kiểm duyệt nội dung: ${onOff(mod.filterEnabled)} (chế độ: ${mod.filterMode})
Chặn link: ${onOff(mod.antiLinkEnabled)}
Chặn sticker: ${onOff(mod.antiStickerEnabled)}
Chặn ảnh: ${onOff(mod.antiImageEnabled)}
Chống nuke: ${onOff(nuke.enabled)} (ngưỡng: ${nuke.threshold})
Chống flood/spam: ${onOff(flood.enabled)} (ngưỡng: ${flood.threshold} tin/8s)`;

      return api.sendMessage(info, threadId, type);
    } catch (err) {
      console.error("❌ Lỗi lấy thông tin nhóm:", err);
      return api.sendMessage("❌ Không lấy được thông tin nhóm.", threadId, type);
    }
  }
};