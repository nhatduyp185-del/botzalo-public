// import { createRequire } from "module";
// import dotenv from "dotenv";
// import fs from "fs";
// import path from "path";
// import { fileURLToPath } from "url";
// import moderation from "./utils/moderation.js";
// import { checkViolationAI } from "./utils/aiModeration.js";
// import warnStore from "./utils/warnStore.js";
// import permission from "./utils/permission.js";
// import antiNuke from "./utils/antiNuke.js";
// import prefixStore from "./utils/prefixStore.js";
// import { isGroupAdmin } from "./utils/groupHelper.js";
// import relayStore from "./utils/relayStore.js";
// import antiFlood from "./utils/antiFlood.js";
// import { startTerminal } from "./utils/terminalCli.js";
// import sharp from "sharp";
// import GroupScanner from "./utils/groupScanner.js";
// import scheduler from "./utils/scheduler.js";
// import botMessageLog from "./utils/botMessageLog.js";
// import antiRename from "./utils/antiRename.js";
// import LicenseManager from "./utils/licenseManager.js";
// import dashboard from "./utils/dashboard.js";
// dotenv.config(); // nạp biến môi trường từ file .env

// const require = createRequire(import.meta.url);

// const zca = require("zca-js");
// const { Zalo } = zca;

// const __dirname = path.dirname(fileURLToPath(import.meta.url));
// const PREFIXES = ["/", "!"]; // các prefix lệnh được hỗ trợ
// const MAX_AUTO_WARN = 3; // số lần vi phạm tối đa trước khi tự động kick

// // Tự động load tất cả lệnh trong thư mục command/
// // Quét đệ quy thư mục command/ (kể cả các thư mục con như admin/, group/, utility/...)
// function listJsFiles(dir) {
//   let results = [];
//   const entries = fs.readdirSync(dir, { withFileTypes: true });

//   for (const entry of entries) {
//     const fullPath = path.join(dir, entry.name);
//     if (entry.isDirectory()) {
//       results = results.concat(listJsFiles(fullPath));
//     } else if (entry.name.endsWith(".js")) {
//       results.push(fullPath);
//     }
//   }

//   return results;
// }

// async function loadCommands() {
//   const commands = new Map();
//   const commandDir = path.join(__dirname, "command");

//   if (!fs.existsSync(commandDir)) return commands;

//   const files = listJsFiles(commandDir);

//   for (const filePath of files) {
//     const mod = await import(`file://${filePath}`);
//     const command = mod.default;

//     if (command?.name) {
//       commands.set(command.name, command);
//       console.log(`📦 Đã load lệnh: ${command.name}`);
//     }
//   }

//   return commands;
// }

// // Xử lý 1 vi phạm: thử xoá tin, nếu không xoá được thì cảnh báo + cộng warn, đủ ngưỡng sẽ tự kick
// async function handleViolation(api, message, reason) {
//   const threadId = message.threadId;
//   const type = message.type;
//   const violatorId = message.data.uidFrom;
//   let deleted = false;

//   try {
//     await api.deleteMessage(
//       {
//         data: {
//           cliMsgId: message.data.cliMsgId,
//           msgId: message.data.msgId,
//           uidFrom: violatorId
//         },
//         threadId,
//         type
//       },
//       false // xoá cho tất cả, không chỉ riêng bot
//     );
//     deleted = true;
//   } catch (err) {
//     // Zalo không cho phép xoá tin của người khác cho tất cả (giới hạn nền tảng, không phải lỗi code)
//     console.error("⚠️ Không thể xoá tin (Zalo không hỗ trợ xoá tin người khác):", err.message || err);
//   }

//   if (deleted) {
//     await api.sendMessage(`🛡️ Đã xoá 1 tin nhắn vì ${reason}.`, threadId, type);
//     return;
//   }

//   // Fallback: không xoá được thì cảnh báo + cộng warn, đủ ngưỡng sẽ tự kick
//   const count = warnStore.addWarn(threadId, violatorId);
//   await api.sendMessage(
//     `🛡️ Phát hiện vi phạm (${reason}) nhưng bot không thể xoá tin (Zalo giới hạn quyền này).\n⚠️ Đã cảnh cáo thành viên (${count}/${MAX_AUTO_WARN}).`,
//     threadId,
//     type
//   );

//   if (count >= MAX_AUTO_WARN) {
//     await api.removeUserFromGroup(violatorId, threadId).catch(() => {});
//     warnStore.resetWarn(threadId, violatorId);
//     await api.sendMessage(
//       `🚫 Thành viên đã vi phạm đủ ${MAX_AUTO_WARN} lần và bị tự động đuổi khỏi nhóm.`,
//       threadId,
//       type
//     );
//   }
// }

// // Xử lý relay: người lạ nhắn riêng cho bot -> chuyển tiếp cho owner.
// // Owner dùng tính năng Reply (trả lời/quote) của Zalo trên tin đó -> bot gửi lại nội dung cho người lạ.
// async function handleRelay(api, message, text) {
//   const senderId = message.data?.uidFrom;
//   const ownerId = permission.getPrimaryOwner();
//   if (!ownerId) return; // chưa cấu hình BOT_OWNER_IDS trong .env

//   if (String(senderId) === String(ownerId)) {
//     // Owner đang trả lời ai đó bằng tính năng Reply của Zalo
//     const quote = message.data?.quote;
//     const targetSenderId = relayStore.lookupBySenderQuote(quote);

//     if (!targetSenderId) {
//       // Owner nhắn bot nhưng không Reply vào tin nào -> không phải thao tác chuyển tiếp, bỏ qua
//       return;
//     }

//     try {
//       await api.sendMessage(text, targetSenderId, 0);
//       await api.sendMessage("✅ Đã gửi trả lời tới người dùng.", ownerId, 0);
//     } catch (err) {
//       console.error("❌ Không gửi được trả lời tới người dùng:", err);
//       await api.sendMessage("❌ Gửi trả lời thất bại (người này có thể đã chặn bot).", ownerId, 0);
//     }
//     return;
//   }

//   // Người lạ (không phải owner) nhắn riêng cho bot -> chuyển tiếp nội dung cho owner
//   try {
//     const result = await api.sendMessage(
//       `📩 Tin nhắn mới (uid: ${senderId}):\n${text}\n\n💬 Dùng tính năng Reply (trả lời) ngay tin này để gửi lại cho họ.`,
//       ownerId,
//       0
//     );
//     const sentMsgId = result?.message?.msgId;
//     relayStore.record(sentMsgId, senderId);
//   } catch (err) {
//     console.error("❌ Không thể chuyển tiếp tin nhắn tới owner:", err);
//   }
// }

// async function start() {
//   // Options phải truyền vào constructor, không gán qua prototype
//   // const client = new Zalo({
//   //   checkUpdate: false
//   // });
//   const client = new Zalo({
//   checkUpdate: false,

//   imageMetadataGetter: async (filePath) => {
//     const buffer = await fs.promises.readFile(filePath);
//     const meta = await sharp(buffer).metadata();

//     return {
//       width: meta.width || 0,
//       height: meta.height || 0,
//       size: buffer.length
//     };
//   }
// });
// const cookie = JSON.parse(require("fs").readFileSync("./cookie.json"));

//   // API public là login(), loginCookie() là method private trong thư viện
//   const api = await client.login({
//     cookie,
//     imei: process.env.ZALO_IMEI,
//     userAgent: process.env.ZALO_UA
//   });

//   console.log("✅ LOGIN OK");

//   const commands = await loadCommands();

//   api.listener.on("message", async (message) => {
//     // Bỏ qua tin nhắn do chính bot gửi - nhưng vẫn ghi nhận lại để lệnh !del có thể xoá hàng loạt
//     if (message.isSelf) {
//       if (message.type === 1) {
//         botMessageLog.record(
//           message.threadId,
//           message.data?.msgId,
//           message.data?.cliMsgId,
//           message.data?.uidFrom
//         );
//       }
//       return;
//     }

//     const threadId = message.threadId;
//     const type = message.type;
//     if (threadId && type === 1) {
//         await GroupScanner.scanAndSave(api, threadId, message);
//     }

//     const content = message.data?.content;
//     const text = typeof content === "string" ? content : content?.title;

//     // ---- Anti sticker/ảnh + anti-flood (chạy cho cả nhóm, dù tin có phải text hay không) ----
//     // Owner / Bot Admin được miễn trừ hoàn toàn
//     if (type === 1 && !permission.isBotManager(message.data?.uidFrom)) {
//       const msgType = message.data?.msgType;
//       const mediaReason = moderation.checkMediaViolation(threadId, msgType);

//       if (mediaReason) {
//         await handleViolation(api, message, mediaReason);
//         return;
//       }

//       const isFlooding = antiFlood.recordMessage(threadId, message.data?.uidFrom);
//       if (isFlooding) {
//         await handleViolation(api, message, "gửi tin quá nhanh (flood/spam)");
//         antiFlood.resetUser(threadId, message.data?.uidFrom);
//         return;
//       }
//     }

//     // ---- Auto kiểm duyệt: badword/AI + anti-link (chỉ áp dụng trong nhóm) ----
//     // Owner / Bot Admin không bao giờ bị kiểm duyệt, dù họ nhắn gì
//     if (typeof text === "string" && !permission.isBotManager(message.data?.uidFrom)) {
//       const config = moderation.getGroupConfig(threadId);
//       let reason = null;

//       if (config.filterEnabled) {
//         if (config.filterMode === "ai") {
//           const result = await checkViolationAI(text);
//           if (result.violation) reason = result.reason;
//         } else {
//           reason = moderation.checkViolation(threadId, text);
//         }
//       }

//       // Anti-link là cờ riêng, hoạt động độc lập với filter từ cấm/AI ở trên
//       if (!reason) {
//         reason = moderation.checkAntiLink(threadId, text);
//       }

//       if (reason) {
//         await handleViolation(api, message, reason);
//         return; // không xử lý tiếp như lệnh
//       }
//     }

//     if (typeof text !== "string") return;

//     const customPrefix = prefixStore.getCustomPrefix(threadId);
//     const activePrefixes = customPrefix ? [...PREFIXES, customPrefix] : PREFIXES;

//     const matchedPrefix = activePrefixes.find((p) => text.startsWith(p));

//     if (!matchedPrefix) {
//       // Không phải lệnh -> nếu là chat riêng (DM, không phải nhóm) thì xử lý relay với owner
//       if (type === 0) {
//         await handleRelay(api, message, text);
//       }
//       return;
//     }

//     const args = text.slice(matchedPrefix.length).trim().split(/\s+/).filter(Boolean);
//     const commandName = (args.shift() || "").toLowerCase();

//     // Gõ prefix mà không kèm lệnh -> hiện bảng danh sách lệnh theo từng mục, lọc theo quyền
//     if (!commandName) {
//       const senderId = message.data?.uidFrom;
//       const isAdmin =
//         type === 1 // ThreadType.Group
//           ? await isGroupAdmin(api, threadId, senderId)
//           : permission.isBotManager(senderId);

//       const visibleCommands = [...commands.values()].filter((c) => isAdmin || !c.adminOnly);

//       const CATEGORY_ICON = {
//         "Quản trị": "👮",
//         "Quản lý nhóm": "👥",
//         Anti: "🛡️",
//         "Tiện ích": "⚙️",
//         "Chủ bot": "👑"
//       };
//       const CATEGORY_ORDER = ["Quản trị", "Quản lý nhóm", "Anti", "Tiện ích", "Chủ bot"];

//       const grouped = {};
//       for (const c of visibleCommands) {
//         const cat = c.category || "Khác";
//         if (!grouped[cat]) grouped[cat] = [];
//         grouped[cat].push(c);
//       }

//       const orderedCats = [...CATEGORY_ORDER.filter((c) => grouped[c]), ...Object.keys(grouped).filter((c) => !CATEGORY_ORDER.includes(c))];

//       const sections = orderedCats.map((cat) => {
//         const icon = CATEGORY_ICON[cat] || "📌";
//         const lines = grouped[cat].map((c) => `• ${matchedPrefix}${c.name} - ${c.description || "Không có mô tả"}`).join("\n");
//         return `${icon} ${cat}\n${lines}`;
//       });

//       const title = isAdmin ? "📋 DANH SÁCH LỆNH (ADMIN)" : "📋 DANH SÁCH LỆNH";
//       return api.sendMessage(`${title}\n\n${sections.join("\n\n")}`, threadId, type);
//     }

//     const command = commands.get(commandName);

//     if (!command) return;

//     // ---- Gating license: nhóm hết hạn/chưa active thì chỉ dùng được vài lệnh tối thiểu ----
//     const FREE_COMMANDS = ["license", "ping", "id", "groupid"];
//     if (type === 1 && !FREE_COMMANDS.includes(commandName) && !permission.isBotManager(message.data?.uidFrom)) {
//       const status = LicenseManager.getStatus(threadId);
//       if (!status.active) {
//         return api.sendMessage(
//           "🔒 Nhóm này chưa có license hợp lệ hoặc đã hết hạn.\nDùng !license info để xem chi tiết, hoặc liên hệ chủ bot để gia hạn.",
//           threadId,
//           type
//         );
//       }
//     }

//     try {
//       await command.execute(api, message, args, commands);
//     } catch (err) {
//       console.error(`❌ Lỗi khi chạy lệnh "${commandName}":`, err);
//     }
//   });

//   // ---- Anti-nuke: phát hiện kick/ban/cấp quyền dồn dập bất thường ----
//   const DANGEROUS_EVENTS = ["remove_member", "block_member", "add_admin"];

//   api.listener.on("group_event", async (event) => {
//     try {
//       if (!DANGEROUS_EVENTS.includes(event.type)) return;

//       const groupId = event.threadId;
//       const actorId = event.data?.sourceId;
//       if (!groupId || !actorId) return;

//       // Owner/Bot Admin được miễn trừ hoàn toàn khỏi anti-nuke
//       if (permission.isBotManager(actorId)) return;

//       const isNuking = antiNuke.recordAction(groupId, actorId);
//       if (!isNuking) return;

//       console.log(`🚨 Phát hiện nghi nuke nhóm ${groupId} bởi ${actorId}`);

//       // Tước quyền phó nhóm (nếu có) và đuổi luôn kẻ nghi nuke ra khỏi nhóm
//       await api.removeGroupDeputy(actorId, groupId).catch(() => {});
//       await api.removeUserFromGroup(actorId, groupId).catch(() => {});
//       antiNuke.resetActor(groupId, actorId);

//       await api.sendMessage(
//         `🚨 PHÁT HIỆN HÀNH VI NUKE NHÓM!\nMột tài khoản vừa thực hiện nhiều hành động nguy hiểm (kick/ban/cấp quyền) liên tục.\n✅ Đã tự động tước quyền và đuổi khỏi nhóm để bảo vệ thành viên.`,
//         groupId,
//         1
//       );
//     } catch (err) {
//       console.error("❌ Lỗi xử lý anti-nuke:", err);
//     }
//   });

//   // ---- Anti-rename: tự khôi phục tên/avatar nhóm nếu bị đổi mà không phải owner/bot admin ----
//   api.listener.on("group_event", async (event) => {
//     try {
//       if (event.type !== "update" && event.type !== "update_avatar") return;

//       const groupId = event.threadId;
//       const actorId = event.data?.sourceId;
//       if (!groupId) return;

//       const config = antiRename.getConfig(groupId);
//       if (!config.enabled) return;

//       // Owner/Bot Admin được miễn trừ - đổi tên/avatar của họ sẽ trở thành "bản gốc" mới
//       if (permission.isBotManager(actorId)) {
//         antiRename.setBaseline(groupId, event.data?.groupName, event.data?.avt);
//         return;
//       }

//       if (event.type === "update" && config.savedName && event.data?.groupName !== config.savedName) {
//         await api.changeGroupName(config.savedName, groupId).catch(() => {});
//         await api.sendMessage(
//           `🛡️ Phát hiện đổi tên nhóm trái phép. Đã tự động khôi phục lại tên cũ: "${config.savedName}"`,
//           groupId,
//           1
//         );
//       }

//       if (event.type === "update_avatar" && config.savedAvatar) {
//         // Lưu ý: chỉ cảnh báo, không tự khôi phục avatar (cần tải lại file ảnh, phức tạp hơn đổi tên)
//         await api.sendMessage(
//           `🛡️ Phát hiện đổi ảnh đại diện nhóm trái phép. Hãy tự đổi lại nếu cần (bot chưa hỗ trợ tự khôi phục avatar).`,
//           groupId,
//           1
//         );
//       }
//     } catch (err) {
//       console.error("❌ Lỗi xử lý anti-rename:", err);
//     }
//   });

//   api.listener.start();

//   // Khởi động bộ hẹn giờ nhắn tin tự động
//   scheduler.start(api);

//   // Khởi động dashboard quản lý license (chỉ truy cập được từ localhost)
//   dashboard.start(api);

//   // Cho phép nhập lệnh trực tiếp trên terminal, không cần qua Zalo
//   startTerminal(api, commands);
// }

// start().catch((err) => {
//   console.error("❌ LOGIN FAILED:", err);
// });
import { createRequire } from "module";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import moderation from "./utils/moderation.js";
import { checkViolationAI } from "./utils/aiModeration.js";
import warnStore from "./utils/warnStore.js";
import permission from "./utils/permission.js";
import antiNuke from "./utils/antiNuke.js";
import prefixStore from "./utils/prefixStore.js";
import { isGroupAdmin } from "./utils/groupHelper.js";
import relayStore from "./utils/relayStore.js";
import antiFlood from "./utils/antiFlood.js";
import { startTerminal } from "./utils/terminalCli.js";
import sharp from "sharp";
import GroupScanner from "./utils/groupScanner.js";
import scheduler from "./utils/scheduler.js";
import botMessageLog from "./utils/botMessageLog.js";
import antiRename from "./utils/antiRename.js";
import LicenseManager from "./utils/licenseManager.js";
import dashboard from "./utils/dashboard.js";

dotenv.config(); // nạp biến môi trường từ file .env

const require = createRequire(import.meta.url);

const zca = require("zca-js");
const { Zalo } = zca;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PREFIXES = ["/", "!"]; // các prefix lệnh được hỗ trợ
const MAX_AUTO_WARN = 3; // số lần vi phạm tối đa trước khi tự động kick

// Tự động load tất cả lệnh trong thư mục command/
// Quét đệ quy thư mục command/ (kể cả các thư mục con như admin/, group/, utility/...)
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

async function loadCommands() {
  const commands = new Map();
  const commandDir = path.join(__dirname, "command");

  if (!fs.existsSync(commandDir)) return commands;

  const files = listJsFiles(commandDir);

  for (const filePath of files) {
    const mod = await import(`file://${filePath}`);
    const command = mod.default;

    if (command?.name) {
      commands.set(command.name, command);
      console.log(`📦 Đã load lệnh: ${command.name}`);
    }
  }

  return commands;
}

// Xử lý 1 vi phạm: thử xoá tin, nếu không xoá được thì cảnh báo + cộng warn, đủ ngưỡng sẽ tự kick
async function handleViolation(api, message, reason) {
  const threadId = message.threadId;
  const type = message.type;
  const violatorId = message.data.uidFrom;
  let deleted = false;

  try {
    await api.deleteMessage(
      {
        data: {
          cliMsgId: message.data.cliMsgId,
          msgId: message.data.msgId,
          uidFrom: violatorId
        },
        threadId,
        type
      },
      false // xoá cho tất cả, không chỉ riêng bot
    );
    deleted = true;
  } catch (err) {
    // Zalo không cho phép xoá tin của người khác cho tất cả (giới hạn nền tảng, không phải lỗi code)
    console.error("⚠️ Không thể xoá tin (Zalo không hỗ trợ xoá tin người khác):", err.message || err);
  }

  if (deleted) {
    await api.sendMessage(`🛡️ Đã xoá 1 tin nhắn vì ${reason}.`, threadId, type);
    return;
  }

  // Fallback: không xoá được thì cảnh báo + cộng warn, đủ ngưỡng sẽ tự kick
  const count = warnStore.addWarn(threadId, violatorId);
  await api.sendMessage(
    `🛡️ Phát hiện vi phạm (${reason}) nhưng bot không thể xoá tin (Zalo giới hạn quyền này).\n⚠️ Đã cảnh cáo thành viên (${count}/${MAX_AUTO_WARN}).`,
    threadId,
    type
  );

  if (count >= MAX_AUTO_WARN) {
    await api.removeUserFromGroup(violatorId, threadId).catch(() => {});
    warnStore.resetWarn(threadId, violatorId);
    await api.sendMessage(
      `🚫 Thành viên đã vi phạm đủ ${MAX_AUTO_WARN} lần và bị tự động đuổi khỏi nhóm.`,
      threadId,
      type
    );
  }
}

// Xử lý relay: người lạ nhắn riêng cho bot -> chuyển tiếp cho owner.
// Owner dùng tính năng Reply (trả lời/quote) của Zalo trên tin đó -> bot gửi lại nội dung cho người lạ.
async function handleRelay(api, message, text) {
  const senderId = message.data?.uidFrom;
  const ownerId = permission.getPrimaryOwner();
  if (!ownerId) return; // chưa cấu hình BOT_OWNER_IDS trong .env

  if (String(senderId) === String(ownerId)) {
    // Owner đang trả lời ai đó bằng tính năng Reply của Zalo
    const quote = message.data?.quote;
    const targetSenderId = relayStore.lookupBySenderQuote(quote);

    if (!targetSenderId) {
      // Owner nhắn bot nhưng không Reply vào tin nào -> không phải thao tác chuyển tiếp, bỏ qua
      return;
    }

    try {
      await api.sendMessage(text, targetSenderId, 0);
      await api.sendMessage("✅ Đã gửi trả lời tới người dùng.", ownerId, 0);
    } catch (err) {
      console.error("❌ Không gửi được trả lời tới người dùng:", err);
      await api.sendMessage("❌ Gửi trả lời thất bại (người này có thể đã chặn bot).", ownerId, 0);
    }
    return;
  }

  // Người lạ (không phải owner) nhắn riêng cho bot -> chuyển tiếp nội dung cho owner
  try {
    const result = await api.sendMessage(
      `📩 Tin nhắn mới (uid: ${senderId}):\n${text}\n\n💬 Dùng tính năng Reply (trả lời) ngay tin này để gửi lại cho họ.`,
      ownerId,
      0
    );
    const sentMsgId = result?.message?.msgId;
    relayStore.record(sentMsgId, senderId);
  } catch (err) {
    console.error("❌ Không thể chuyển tiếp tin nhắn tới owner:", err);
  }
}

async function start() {
  const client = new Zalo({
    checkUpdate: false,
    imageMetadataGetter: async (filePath) => {
      const buffer = await fs.promises.readFile(filePath);
      const meta = await sharp(buffer).metadata();

      return {
        width: meta.width || 0,
        height: meta.height || 0,
        size: buffer.length
      };
    }
  });
  
  const cookie = JSON.parse(require("fs").readFileSync("./cookie.json"));

  const api = await client.login({
    cookie,
    imei: process.env.ZALO_IMEI,
    userAgent: process.env.ZALO_UA
  });

  console.log("✅ LOGIN OK");

  const commands = await loadCommands();

  api.listener.on("message", async (message) => {
    // Bỏ qua tin nhắn do chính bot gửi - nhưng vẫn ghi nhận lại để lệnh !del có thể xoá hàng loạt
    if (message.isSelf) {
      if (message.type === 1) {
        botMessageLog.record(
          message.threadId,
          message.data?.msgId,
          message.data?.cliMsgId,
          message.data?.uidFrom
        );
      }
      return;
    }

    const threadId = message.threadId;
    const type = message.type;
    if (threadId && type === 1) {
        await GroupScanner.scanAndSave(api, threadId, message);
    }

    const content = message.data?.content;
    const text = typeof content === "string" ? content : content?.title;

    // ---- Anti sticker/ảnh + anti-flood (chạy cho cả nhóm, dù tin có phải text hay không) ----
    if (type === 1 && !permission.isBotManager(message.data?.uidFrom)) {
      const msgType = message.data?.msgType;
      const mediaReason = moderation.checkMediaViolation(threadId, msgType);

      if (mediaReason) {
        await handleViolation(api, message, mediaReason);
        return;
      }

      const isFlooding = antiFlood.recordMessage(threadId, message.data?.uidFrom);
      if (isFlooding) {
        await handleViolation(api, message, "gửi tin quá nhanh (flood/spam)");
        antiFlood.resetUser(threadId, message.data?.uidFrom);
        return;
      }
    }

    // ---- Auto kiểm duyệt: badword/AI + anti-link (chỉ áp dụng trong nhóm) ----
    if (typeof text === "string" && !permission.isBotManager(message.data?.uidFrom)) {
      const config = moderation.getGroupConfig(threadId);
      let reason = null;

      if (config.filterEnabled) {
        if (config.filterMode === "ai") {
          const result = await checkViolationAI(text);
          if (result.violation) reason = result.reason;
        } else {
          reason = moderation.checkViolation(threadId, text);
        }
      }

      if (!reason) {
        reason = moderation.checkAntiLink(threadId, text);
      }

      if (reason) {
        await handleViolation(api, message, reason);
        return; 
      }
    }

    if (typeof text !== "string") return;

    const customPrefix = prefixStore.getCustomPrefix(threadId);
    const activePrefixes = customPrefix ? [...PREFIXES, customPrefix] : PREFIXES;

    const matchedPrefix = activePrefixes.find((p) => text.startsWith(p));

    if (!matchedPrefix) {
      if (type === 0) {
        await handleRelay(api, message, text);
      }
      return;
    }

    const args = text.slice(matchedPrefix.length).trim().split(/\s+/).filter(Boolean);
    const commandName = (args.shift() || "").toLowerCase();

    if (!commandName) {
      const senderId = message.data?.uidFrom;
      const isAdmin =
        type === 1 
          ? await isGroupAdmin(api, threadId, senderId)
          : permission.isBotManager(senderId);

      const visibleCommands = [...commands.values()].filter((c) => isAdmin || !c.adminOnly);

      const CATEGORY_ICON = {
        "Quản trị": "👮",
        "Quản lý nhóm": "👥",
        Anti: "🛡️",
        "Tiện ích": "⚙️",
        "Chủ bot": "👑"
      };
      const CATEGORY_ORDER = ["Quản trị", "Quản lý nhóm", "Anti", "Tiện ích", "Chủ bot"];

      const grouped = {};
      for (const c of visibleCommands) {
        const cat = c.category || "Khác";
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(c);
      }

      const orderedCats = [...CATEGORY_ORDER.filter((c) => grouped[c]), ...Object.keys(grouped).filter((c) => !CATEGORY_ORDER.includes(c))];

      const sections = orderedCats.map((cat) => {
        const icon = CATEGORY_ICON[cat] || "📌";
        const lines = grouped[cat].map((c) => `• ${matchedPrefix}${c.name} - ${c.description || "Không có mô tả"}`).join("\n");
        return `${icon} ${cat}\n${lines}`;
      });

      const title = isAdmin ? "📋 DANH SÁCH LỆNH (ADMIN)" : "📋 DANH SÁCH LỆNH";
      return api.sendMessage(`${title}\n\n${sections.join("\n\n")}`, threadId, type);
    }

    const command = commands.get(commandName);

    if (!command) return;

    // ---- Gating license: nhóm hết hạn/chưa active thì chỉ dùng được vài lệnh tối thiểu ----
    const FREE_COMMANDS = ["license", "ping", "id", "groupid"];
    if (type === 1 && !FREE_COMMANDS.includes(commandName) && !permission.isBotManager(message.data?.uidFrom)) {
      const status = LicenseManager.getStatus(threadId);
      if (!status.active) {
        return api.sendMessage(
          "🔒 Nhóm này chưa có license hợp lệ hoặc đã hết hạn.\nDùng !license info để xem chi tiết, hoặc liên hệ chủ bot để gia hạn.",
          threadId,
          type
        );
      }
    }

    try {
      await command.execute(api, message, args, commands);
    } catch (err) {
      console.error(`❌ Lỗi khi chạy lệnh "${commandName}":`, err);
    }
  });

  // ---- Anti-nuke: phát hiện kick/ban/cấp quyền dồn dập bất thường ----
  const DANGEROUS_EVENTS = ["remove_member", "block_member", "add_admin"];

  api.listener.on("group_event", async (event) => {
    try {
      if (!DANGEROUS_EVENTS.includes(event.type)) return;

      const groupId = event.threadId;
      const actorId = event.data?.sourceId;
      if (!groupId || !actorId) return;

      if (permission.isBotManager(actorId)) return;

      const isNuking = antiNuke.recordAction(groupId, actorId);
      if (!isNuking) return;

      console.log(`🚨 Phát hiện nghi nuke nhóm ${groupId} bởi ${actorId}`);

      await api.removeGroupDeputy(actorId, groupId).catch(() => {});
      await api.removeUserFromGroup(actorId, groupId).catch(() => {});
      antiNuke.resetActor(groupId, actorId);

      await api.sendMessage(
        `🚨 PHÁT HIỆN HÀNH VI NUKE NHÓM!\nMột tài khoản vừa thực hiện nhiều hành động nguy hiểm (kick/ban/cấp quyền) liên tục.\n✅ Đã tự động tước quyền và đuổi khỏi nhóm để bảo vệ thành viên.`,
        groupId,
        1
      );
    } catch (err) {
      console.error("❌ Lỗi xử lý anti-nuke:", err);
    }
  });

  // ---- Anti-rename: tự khôi phục tên/avatar nhóm nếu bị đổi mà không phải owner/bot admin ----
  api.listener.on("group_event", async (event) => {
    try {
      if (event.type !== "update" && event.type !== "update_avatar") return;

      const groupId = event.threadId;
      const actorId = event.data?.sourceId;
      if (!groupId) return;

      const config = antiRename.getConfig(groupId);
      if (!config.enabled) return;

      if (permission.isBotManager(actorId)) {
        antiRename.setBaseline(groupId, event.data?.groupName, event.data?.avt);
        return;
      }

      if (event.type === "update" && config.savedName && event.data?.groupName !== config.savedName) {
        await api.changeGroupName(config.savedName, groupId).catch(() => {});
        await api.sendMessage(
          `🛡️ Phát hiện đổi tên nhóm trái phép. Đã tự động khôi phục lại tên cũ: "${config.savedName}"`,
          groupId,
          1
        );
      }

      if (event.type === "update_avatar" && config.savedAvatar) {
        await api.sendMessage(
          `🛡️ Phát hiện đổi ảnh đại diện nhóm trái phép. Hãy tự đổi lại nếu cần (bot chưa hỗ trợ tự khôi phục avatar).`,
          groupId,
          1
        );
      }
    } catch (err) {
      console.error("❌ Lỗi xử lý anti-rename:", err);
    }
  });

  api.listener.start();
  scheduler.start(api);

  // Khởi động dashboard. Hỗ trợ truyền port từ biến môi trường (PORT) nếu dùng nền tảng cloud
  const port = process.env.PORT || 3939;
  dashboard.start(api, port);

  startTerminal(api, commands);
}

start().catch((err) => {
  console.error("❌ LOGIN FAILED:", err);
});