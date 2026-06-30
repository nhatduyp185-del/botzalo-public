import { isGroupAdmin } from "../../utils/groupHelper.js";
import ScheduleStore from "../../utils/scheduleStore.js";

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/; // HH:mm 24h

const HELP = `⏰ LỆNH HẸN GIỜ NHẮN TIN

!schedule add <HH:mm> <nội dung>       - Thêm lịch (không tag ai)
!schedule add <HH:mm> @all <nội dung>  - Thêm lịch, tự tag @All
!schedule list                          - Xem danh sách lịch trong nhóm
!schedule remove <id>                   - Xoá 1 lịch (xem id bằng !schedule list)

Ví dụ:
!schedule add 08:00 @all Bắt đầu thu gmail nha
!schedule add 12:00 @all Tranh thủ tạo gmail đi
!schedule add 21:00 @all Bắt đầu gom nha
!schedule add 22:00 @all Ngừng thu`;

export default {
    name: "schedule",
    category: "Quản lý nhóm",
    description: "Hẹn giờ tự động nhắn tin trong nhóm: !schedule add/list/remove",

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

        const sub = (args[0] || "").toLowerCase();

        if (sub === "add") {
            const time = args[1];

            if (!time || !TIME_REGEX.test(time)) {
                return api.sendMessage("⚠️ Giờ không hợp lệ. Định dạng: HH:mm (24h), ví dụ 08:00 hoặc 21:30.", threadId, type);
            }

            let rest = args.slice(2);
            let tagAll = false;

            if (rest[0]?.toLowerCase() === "@all") {
                tagAll = true;
                rest = rest.slice(1);
            }

            const content = rest.join(" ").trim();
            if (!content) {
                return api.sendMessage(HELP, threadId, type);
            }

            const item = ScheduleStore.add(threadId, time, content, tagAll);
            return api.sendMessage(
                `✅ Đã thêm lịch hẹn giờ ${time}${tagAll ? " (kèm @All)" : ""}:\n"${content}"\nID: ${item.id}`,
                threadId,
                type
            );
        }

        if (sub === "list") {
            const items = ScheduleStore.list(threadId);
            if (items.length === 0) {
                return api.sendMessage("⏰ Nhóm này chưa có lịch hẹn giờ nào.", threadId, type);
            }
            const lines = items
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((s) => `• [${s.id}] ${s.time}${s.tagAll ? " (@All)" : ""}: ${s.content}`)
                .join("\n");
            return api.sendMessage(`⏰ DANH SÁCH LỊCH HẸN GIỜ:\n${lines}`, threadId, type);
        }

        if (sub === "remove") {
            const id = args[1];
            if (!id) {
                return api.sendMessage("⚠️ Cú pháp: !schedule remove <id> (xem id bằng !schedule list)", threadId, type);
            }
            const ok = ScheduleStore.remove(threadId, id);
            return api.sendMessage(ok ? "✅ Đã xoá lịch hẹn giờ." : "❌ Không tìm thấy id này.", threadId, type);
        }

        return api.sendMessage(HELP, threadId, type);
    }
};
