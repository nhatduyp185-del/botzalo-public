// import permission from "../../utils/permission.js";
// import { resolveTargetWithContent } from "../../utils/targetResolver.js";

// const MAX_SPAM_COUNT = 20; // giới hạn để tránh bị Zalo giới hạn/khoá tài khoản
// const DELAY_MS = 1200; // khoảng nghỉ giữa mỗi lần gửi, tránh gửi quá nhanh

// function sleep(ms) {
//   return new Promise((resolve) => setTimeout(resolve, ms));
// }

// export default {
//   name: "spam",
//   category: "Chủ bot",
//   adminOnly: true,
//   description: "[Chỉ Owner/Bot Admin] Spam tin nhắn RIÊNG tới 1 người: !spam <số lần> @mention <nội dung> hoặc !spam <số lần> <id> <nội dung>",

//   async execute(api, message, args) {
//     const threadId = message.threadId;
//     const type = message.type;
//     const senderId = message.data?.uidFrom;

//     const allowed = permission.isBotManager(senderId);
//     if (!allowed) {
//       return api.sendMessage("🚫 Chỉ Owner/Bot Admin mới được dùng lệnh này.", threadId, type);
//     }

//     const count = parseInt(args[0], 10);
//     if (!count || count < 1) {
//       return api.sendMessage(
//         "⚠️ Cú pháp: !spam <số lần> @mention <nội dung> hoặc !spam <số lần> <id> <nội dung>",
//         threadId,
//         type
//       );
//     }

//     if (count > MAX_SPAM_COUNT) {
//       return api.sendMessage(`⚠️ Số lần spam tối đa là ${MAX_SPAM_COUNT} (để tránh bị Zalo giới hạn).`, threadId, type);
//     }

//     // Bỏ phần tử đầu (số lần), phần còn lại mới chứa @mention/id + nội dung
//     const subArgs = args.slice(1);
//     const { uid: targetUid, content } = resolveTargetWithContent(message, subArgs);

//     if (!targetUid || !content) {
//       return api.sendMessage(
//         "⚠️ Cú pháp: !spam <số lần> @mention <nội dung> hoặc !spam <số lần> <id> <nội dung>",
//         threadId,
//         type
//       );
//     }

//     await api.sendMessage(`🔁 Đang gửi ${count} tin nhắn riêng tới thành viên...`, threadId, type);

//     let sentCount = 0;
//     for (let i = 0; i < count; i++) {
//       try {
//         // ThreadType.User = 0 -> gửi tin nhắn riêng (DM), không gửi vào nhóm
//         await api.sendMessage(content, targetUid, 0);
//         sentCount++;
//       } catch (err) {
//         console.error(`❌ Lỗi gửi tin riêng lần ${i + 1}:`, err);
//         break;
//       }

//       if (i < count - 1) await sleep(DELAY_MS);
//     }

//     await api.sendMessage(
//       sentCount === count
//         ? `✅ Đã gửi xong ${sentCount} tin nhắn riêng.`
//         : `⚠️ Chỉ gửi được ${sentCount}/${count} tin (có thể người này chưa từng chat với bot, hoặc bị Zalo chặn).`,
//       threadId,
//       type
//     );
//   }
// };

// Đã xóa import permission vì không còn cần thiết
import { resolveTargetWithContent } from "../../utils/targetResolver.js";

const MAX_SPAM_COUNT = 20; // giới hạn để tránh bị Zalo giới hạn/khoá tài khoản
const DELAY_MS = 1200; // khoảng nghỉ giữa mỗi lần gửi, tránh gửi quá nhanh
const ALLOWED_ID = "6137610487554811175"; // ID duy nhất được phép dùng lệnh

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default {
  name: "spam",
  category: "Chủ bot",
  adminOnly: true,
  description: "[Chỉ định ID] Spam tin nhắn RIÊNG tới 1 người: !spam <số lần> @mention <nội dung> hoặc !spam <số lần> <id> <nội dung>",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    // Kiểm tra xem ID người gửi có khớp với ID được cấp phép hay không
    if (senderId !== ALLOWED_ID) {
      return api.sendMessage("🚫 Chỉ người được chỉ định (ID: 6137610487554811175) mới được dùng lệnh này.", threadId, type);
    }

    const count = parseInt(args[0], 10);
    if (!count || count < 1) {
      return api.sendMessage(
        "⚠️ Cú pháp: !spam <số lần> @mention <nội dung> hoặc !spam <số lần> <id> <nội dung>",
        threadId,
        type
      );
    }

    if (count > MAX_SPAM_COUNT) {
      // Đã thêm dấu backtick (`) để sử dụng template literal
      return api.sendMessage(`⚠️ Số lần spam tối đa là ${MAX_SPAM_COUNT} (để tránh bị Zalo giới hạn).`, threadId, type);
    }

    // Bỏ phần tử đầu (số lần), phần còn lại mới chứa @mention/id + nội dung
    const subArgs = args.slice(1);
    const { uid: targetUid, content } = resolveTargetWithContent(message, subArgs);

    if (!targetUid || !content) {
      return api.sendMessage(
        "⚠️ Cú pháp: !spam <số lần> @mention <nội dung> hoặc !spam <số lần> <id> <nội dung>",
        threadId,
        type
      );
    }

    await api.sendMessage(`🔁 Đang gửi ${count} tin nhắn riêng tới thành viên...`, threadId, type);

    let sentCount = 0;
    for (let i = 0; i < count; i++) {
      try {
        // ThreadType.User = 0 -> gửi tin nhắn riêng (DM), không gửi vào nhóm
        await api.sendMessage(content, targetUid, 0);
        sentCount++;
      } catch (err) {
        console.error(`❌ Lỗi gửi tin riêng lần ${i + 1}:`, err);
        break;
      }

      if (i < count - 1) await sleep(DELAY_MS);
    }

    await api.sendMessage(
      sentCount === count
        ? `✅ Đã gửi xong ${sentCount} tin nhắn riêng.`
        : `⚠️ Chỉ gửi được ${sentCount}/${count} tin (có thể người này chưa từng chat với bot, hoặc bị Zalo chặn).`,
      threadId,
      type
    );
  }
};