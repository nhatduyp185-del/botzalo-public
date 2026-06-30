import { isGroupAdmin } from "../../utils/groupHelper.js";
import warnStore from "../../utils/warnStore.js";
import permission from "../../utils/permission.js";
import { resolveTargetWithContent } from "../../utils/targetResolver.js";

const MAX_WARN = 3; // Số lần warn tối đa trước khi tự động kick

export default {
  name: "warn",
  category: "Quản lý nhóm",
  adminOnly: true,
  description: "Cảnh cáo thành viên: !warn @mention <nội dung> hoặc !warn <id> <nội dung>",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    const allowed = await isGroupAdmin(api, threadId, senderId);
    if (!allowed) {
      return api.sendMessage("🚫 Bạn không có quyền dùng lệnh này (chỉ trưởng/phó nhóm).", threadId, type);
    }

    const { uid: targetUid, content: reasonRaw } = resolveTargetWithContent(message, args);
    if (!targetUid) {
      return api.sendMessage("⚠️ Cú pháp: !warn @mention <nội dung> hoặc !warn <id> <nội dung>", threadId, type);
    }

    // Không ai được warn chủ bot (owner)
    if (permission.isOwner(targetUid)) {
      return api.sendMessage("🚫 Không thể cảnh cáo chủ bot (owner).", threadId, type);
    }

    const reason = reasonRaw || "Không rõ lý do";

    const count = warnStore.addWarn(threadId, targetUid);

    await api.sendMessage(
      `⚠️ Một thành viên đã bị cảnh cáo (${count}/${MAX_WARN})\nLý do: ${reason}`,
      threadId,
      type
    );

    if (count >= MAX_WARN) {
      await api.removeUserFromGroup(targetUid, threadId).catch(() => {});
      warnStore.resetWarn(threadId, targetUid);
      await api.sendMessage(
        `🚫 Thành viên đã đạt ${MAX_WARN} lần cảnh cáo và bị tự động đuổi khỏi nhóm.`,
        threadId,
        type
      );
    }
  }
};

