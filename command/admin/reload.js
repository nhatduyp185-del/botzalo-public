import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import permission from "../../utils/permission.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function listJsFiles(dir) {
  let results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(listJsFiles(fullPath));
    } else if (entry.name.endsWith(".js")) {
      results.push(fullPath);
    }
  }

  return results;
}

export default {
  name: "reload",
  category: "Quản trị",
  adminOnly: true,
  description: "[Chỉ Owner/Bot Admin] Tải lại toàn bộ lệnh từ thư mục command/ mà không cần restart bot",

  async execute(api, message, args, commands) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    if (!permission.isBotManager(senderId)) {
      return api.sendMessage("🚫 Chỉ Owner/Bot Admin mới được dùng lệnh này.", threadId, type);
    }

    try {
      // __dirname = .../command/admin -> lùi 1 cấp ra đúng thư mục command/ gốc
      const commandDir = path.join(__dirname, "..");
      const files = listJsFiles(commandDir);

      commands.clear();

      for (const filePath of files) {
        // Thêm timestamp để bỏ qua cache import của Node, đảm bảo lấy bản mới nhất trên đĩa
        const mod = await import(`file://${filePath}?update=${Date.now()}`);
        const command = mod.default;
        if (command?.name) commands.set(command.name, command);
      }

      return api.sendMessage(`✅ Đã tải lại ${commands.size} lệnh.`, threadId, type);
    } catch (err) {
      console.error("❌ Lỗi khi reload lệnh:", err);
      return api.sendMessage(`❌ Reload lỗi: ${err.message || err}`, threadId, type);
    }
  }
};
