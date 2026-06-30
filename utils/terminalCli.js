import readline from "readline";
import permission from "./permission.js";

/**
 * Bọc lại object `api`: mọi lệnh gọi api.sendMessage(...) sẽ VẪN gửi thật lên Zalo
 * (để admin xem lại trên điện thoại nếu muốn), ĐỒNG THỜI in luôn kết quả ra terminal
 * ngay lập tức, không cần mở Zalo lên xem.
 */
function wrapApiForTerminal(api) {
  return new Proxy(api, {
    get(target, prop) {
      if (prop === "sendMessage") {
        return async (content, threadId, type) => {
          const text = typeof content === "string" ? content : content?.msg || JSON.stringify(content);
          console.log(`\n🤖 [Bot trả lời] ${text}\n> `);

          // Vẫn gửi thật lên Zalo nếu có threadId hợp lệ, để đồng bộ với điện thoại
          if (threadId) {
            try {
              return await target.sendMessage(content, threadId, type);
            } catch {
              return null;
            }
          }
          return null;
        };
      }
      return target[prop];
    }
  });
}

/**
 * Khởi động giao diện nhập lệnh trực tiếp trên terminal.
 * Gõ lệnh KHÔNG cần prefix ("/" hoặc "!"), ví dụ:
 *   ping
 *   manager <id nhóm> filter on      (dùng qua lệnh group có sẵn để chỉ định nhóm)
 *   group <id nhóm> manager kick <id>
 *   exit                              (thoát chương trình)
 */
export function startTerminal(api, commands) {
  const ownerId = permission.getPrimaryOwner();

  if (!ownerId) {
    console.log(
      "⚠️ Chưa cấu hình BOT_OWNER_IDS trong .env -> các lệnh yêu cầu quyền admin sẽ bị từ chối khi gõ qua terminal."
    );
  }

  const terminalApi = wrapApiForTerminal(api);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "> "
  });

  console.log("\n💻 Terminal điều khiển bot đã sẵn sàng. Gõ lệnh trực tiếp (không cần / hoặc !), ví dụ: ping");
  console.log('   Gõ "exit" để dừng bot.\n');
  rl.prompt();

  rl.on("line", async (line) => {
    const input = line.trim();

    if (!input) {
      rl.prompt();
      return;
    }

    if (input === "exit" || input === "quit") {
      console.log("👋 Đang dừng bot...");
      rl.close();
      process.exit(0);
    }

    const args = input.split(/\s+/);
    const commandName = args.shift().toLowerCase();
    const command = commands.get(commandName);

    if (!command) {
      console.log(`❌ Không tìm thấy lệnh "${commandName}". Gõ một tên lệnh hợp lệ.\n`);
      rl.prompt();
      return;
    }

    // Giả lập 1 "tin nhắn" đến từ owner, không gắn vào nhóm/đoạn chat cụ thể nào
    // (các lệnh cần chỉ định nhóm thì dùng qua lệnh "group <id nhóm> <lệnh>" có sẵn)
    const fakeMessage = {
      threadId: ownerId || "terminal",
      type: 0,
      isSelf: false,
      data: {
        uidFrom: ownerId || "terminal",
        content: input,
        mentions: []
      }
    };

    try {
      await command.execute(terminalApi, fakeMessage, args, commands);
    } catch (err) {
      console.error(`❌ Lỗi khi chạy lệnh "${commandName}":`, err);
    }

    rl.prompt();
  });

  rl.on("close", () => {
    console.log("\n👋 Terminal đã đóng.");
  });
}

export default { startTerminal };
