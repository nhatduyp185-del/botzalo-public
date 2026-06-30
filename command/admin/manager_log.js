import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logPath = path.join(__dirname, '../../data/violations.json');

export default {
    name: "managerlog",
    category: "Chủ bot",
    adminOnly: true,
    description: "Xem sổ đen (lịch sử vi phạm) của nhóm. Cú pháp: !managerlog [số lượng]",
    execute: async (api, message, args) => {
        const groupId = message.threadId;

        if (!fs.existsSync(logPath)) {
            return api.sendMessage("✅ Chưa có lịch sử vi phạm nào.", groupId, 1);
        }

        try {
            const db = JSON.parse(fs.readFileSync(logPath, 'utf8'));
            const logs = db[groupId] || [];

            if (logs.length === 0) {
                return api.sendMessage("✅ Chưa có lịch sử vi phạm nào.", groupId, 1);
            }

            // Mặc định xem 10 vi phạm gần nhất, nếu nhập số sẽ hiển thị theo số (tối đa 100)
            let limit = parseInt(args[0]) || 10;
            if (limit > 100) limit = 100;

            const recentLogs = logs.slice(-limit);
            
            let logText = `🚨 SỔ ĐEN - ${recentLogs.length} VI PHẠM GẦN NHẤT:\n\n`;
            
            recentLogs.forEach((log, index) => {
                logText += `${index + 1}. [${log.time}]\n👤 ${log.name}\n⚠️ Lỗi: ${log.reason}\n---\n`;
            });

            // Cắt bớt nếu tin quá dài để tránh Zalo chặn
            if (logText.length > 4000) {
                logText = logText.substring(0, 3950) + "\n... [Đã cắt bớt do danh sách quá dài]";
            }

            api.sendMessage(logText.trim(), groupId, 1);
        } catch (e) {
            console.error("Lỗi đọc sổ đen:", e);
            api.sendMessage("❌ Lỗi khi đọc file log vi phạm.", groupId, 1);
        }
    }
};