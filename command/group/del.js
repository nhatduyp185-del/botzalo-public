import { isGroupAdmin } from "../../utils/groupHelper.js";
import botMessageLog from "../../utils/botMessageLog.js";

export default {
    name: "del",
    category: "Quản lý nhóm",
    description: "Xoá hàng loạt tin nhắn của bot: !del <số lượng>",

    async execute(api, message, args) {
        const threadId = message.threadId;
        const type = message.type;
        const senderId = message.data?.uidFrom;

        if (type !== 1) {
            return api.sendMessage("⚠️ Lệnh này chỉ dùng được trong nhóm.", threadId, type);
        }

        const allowed = await isGroupAdmin(api, threadId, senderId);
        if (!allowed) {
            return api.sendMessage("🚫 Bạn không có quyền dùng lệnh này (chỉ trưởng/phó nhóm).", threadId, type);
        }

        const count = parseInt(args[0], 10);
        if (!count || count < 1) {
            return api.sendMessage("⚠️ Cú pháp: !del <số lượng tin nhắn muốn xoá>\nVí dụ: !del 5", threadId, type);
        }

        const available = botMessageLog.size(threadId);
        if (available === 0) {
            return api.sendMessage(
                "⚠️ Không có tin nhắn nào của bot để xoá.",
                threadId,
                type
            );
        }

        const toDelete = botMessageLog.takeLast(threadId, count);
        let deleted = 0;

        for (const msg of toDelete) {
            try {
                await api.deleteMessage(
                    {
                        data: {
                            cliMsgId: msg.cliMsgId,
                            msgId: msg.msgId,
                            uidFrom: msg.uidFrom
                        },
                        threadId,
                        type
                    },
                    false
                );
                deleted++;
            } catch (err) {
                console.error("❌ Lỗi xoá tin nhắn:", err.message || err);
            }
        }

        return api.sendMessage(
            `✅ Đã xoá ${deleted}/${toDelete.length} tin nhắn của bot.` +
            (toDelete.length < count ? `\n(Bot chỉ nhớ được ${available} tin gần nhất.)` : ""),
            threadId,
            type
        );
    }
};
