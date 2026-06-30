import permission from "../../utils/permission.js";
import LicenseManager from "../../utils/licenseManager.js";

const HELP = `🔑 LỆNH LICENSE

!license info                      - Xem trạng thái license của nhóm này
!license activate <key>            - Kích hoạt license cho nhóm này bằng key

--- Chỉ Owner (chủ bot) ---
!license create <tier> <số ngày>   - Tạo key mới để bán/cấp cho khách
!license extend <số ngày>          - Gia hạn thêm cho nhóm này (không cần key)
!license revoke                    - Thu hồi license của nhóm này (vd: khách không trả tiền)
!license listall                   - Xem tất cả nhóm đang thuê và ngày hết hạn`;

function formatDate(ts) {
  return new Date(ts).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}

export default {
    name: "license",
    category: "Quản trị",
    description: "Quản lý license thuê bot: !license info/activate/create/extend/revoke",

    async execute(api, message, args) {
        const threadId = message.threadId;
        const type = message.type;
        const senderId = message.data?.uidFrom;
        const sub = (args[0] || "").toLowerCase();

        if (sub === "info") {
            const status = LicenseManager.getStatus(threadId);
            if (!status.tier) {
                return api.sendMessage("⚠️ Nhóm này chưa có license. Liên hệ chủ bot để mua, hoặc dùng !license activate <key> nếu đã có.", threadId, type);
            }
            return api.sendMessage(
                `🔑 LICENSE NHÓM NÀY\nGói: ${status.tier}\nTrạng thái: ${status.active ? "✅ Còn hiệu lực" : "❌ Đã hết hạn"}\nCòn lại: ${status.daysLeft} ngày\nHết hạn lúc: ${formatDate(status.expiresAt)}`,
                threadId,
                type
            );
        }

        if (sub === "activate") {
            const key = args[1];
            if (!key) {
                return api.sendMessage("⚠️ Cú pháp: !license activate <key>", threadId, type);
            }
            const result = LicenseManager.activate(threadId, key);
            if (!result.ok) {
                return api.sendMessage(`❌ ${result.error}`, threadId, type);
            }
            return api.sendMessage(
                `✅ Kích hoạt thành công!\nGói: ${result.tier}\nHết hạn lúc: ${formatDate(result.expiresAt)}`,
                threadId,
                type
            );
        }

        // ---- Các lệnh dưới đây CHỈ Owner thật của bot (không phải admin nhóm) mới dùng được ----
        if (!permission.isOwner(senderId)) {
            if (sub === "create" || sub === "extend" || sub === "revoke" || sub === "listall") {
                return api.sendMessage("🚫 Chỉ chủ bot (owner) mới được dùng lệnh này.", threadId, type);
            }
            return api.sendMessage(HELP, threadId, type);
        }

        if (sub === "create") {
            const tier = args[1];
            const days = parseInt(args[2], 10);
            if (!tier || !days || days < 1) {
                return api.sendMessage("⚠️ Cú pháp: !license create <tier> <số ngày>\nVí dụ: !license create pro 30", threadId, type);
            }
            const key = LicenseManager.createKey(tier, days);
            return api.sendMessage(`✅ Đã tạo key mới:\n${key}\nGói: ${tier}, hiệu lực ${days} ngày kể từ lúc khách activate.`, threadId, type);
        }

        if (sub === "extend") {
            const days = parseInt(args[1], 10);
            if (!days || days < 1) {
                return api.sendMessage("⚠️ Cú pháp: !license extend <số ngày> (gia hạn cho NHÓM NÀY)", threadId, type);
            }
            const ok = LicenseManager.extend(threadId, days);
            if (!ok) {
                return api.sendMessage("❌ Nhóm này chưa có license nào để gia hạn. Dùng !license create rồi activate trước.", threadId, type);
            }
            const status = LicenseManager.getStatus(threadId);
            return api.sendMessage(`✅ Đã gia hạn thêm ${days} ngày.\nHết hạn lúc: ${formatDate(status.expiresAt)}`, threadId, type);
        }

        if (sub === "revoke") {
            const ok = LicenseManager.revoke(threadId);
            return api.sendMessage(ok ? "✅ Đã thu hồi license của nhóm này." : "⚠️ Nhóm này không có license nào.", threadId, type);
        }

        if (sub === "listall") {
            const all = LicenseManager.listAll();
            const groupIds = Object.keys(all);
            if (groupIds.length === 0) {
                return api.sendMessage("📋 Chưa có nhóm nào được kích hoạt license.", threadId, type);
            }
            const lines = groupIds.map((gid) => {
                const info = all[gid];
                const daysLeft = Math.max(0, Math.ceil((info.expiresAt - Date.now()) / (24 * 60 * 60 * 1000)));
                return `• ${gid} | ${info.tier} | còn ${daysLeft} ngày`;
            }).join("\n");
            return api.sendMessage(`📋 DANH SÁCH NHÓM ĐANG THUÊ:\n${lines}`, threadId, type);
        }

        return api.sendMessage(HELP, threadId, type);
    }
};
