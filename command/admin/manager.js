import { isGroupAdmin, getGroup } from "../../utils/groupHelper.js";
import moderation from "../../utils/moderation.js";
import permission from "../../utils/permission.js";
import antiNuke from "../../utils/antiNuke.js";
import antiRename from "../../utils/antiRename.js";
import antiFlood from "../../utils/antiFlood.js";
import { resolveTargets } from "../../utils/targetResolver.js";

const HELP = `📋 LỆNH MANAGER

/manager kick @user        - Đuổi thành viên khỏi nhóm
/manager ban @user         - Đuổi và chặn không cho vào lại
/manager unban @user       - Bỏ chặn 1 thành viên
/manager addadmin @user    - Thêm phó nhóm
/manager deladmin @user    - Gỡ phó nhóm

/manager mute on|off       - Bật/tắt chặn nhắn tin (chỉ admin được chat)
/manager approve on|off    - Bật/tắt duyệt thành viên khi vào nhóm
/manager history on|off    - Bật/tắt cho thành viên mới xem lịch sử chat

/manager filter on|off     - Bật/tắt kiểm duyệt nội dung
/manager filter mode ai|keyword - Chọn kiểu kiểm duyệt: keyword (từ cấm/link) hoặc ai (Claude phân tích ngữ cảnh)
/manager addword <từ>      - Thêm từ cấm vào danh sách kiểm duyệt
/manager delword <từ>      - Xoá từ cấm khỏi danh sách
/manager words             - Xem danh sách từ cấm

/manager antilink on|off          - Bật/tắt chặn link (hễ bật là chặn TẤT CẢ link, không ngoại lệ)

/manager antinuke on|off          - Bật/tắt chống nuke nhóm (tự tước quyền + đuổi kẻ kick/ban dồn dập)
/manager antinuke threshold <số>   - Đặt ngưỡng số hành động nguy hiểm trước khi coi là nuke (mặc định 3)

/manager antiflood on|off         - Bật/tắt chống spam tin liên tục (flood)
/manager antiflood threshold <số>  - Đặt ngưỡng số tin tối đa trong 8 giây (mặc định 5)
/manager antisticker on|off       - Bật/tắt chặn sticker
/manager antiimage on|off         - Bật/tắt chặn ảnh
/manager antirename on|off       - Bật/tắt chống đổi tên/avatar nhóm trái phép (tự khôi phục tên khi bị đổi)`;

export default {
  name: "manager",
  category: "Quản trị",
  adminOnly: true,
  description: "Quản lý nhóm: kick/ban/admin/kiểm duyệt",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const senderId = message.data?.uidFrom;

    // Lệnh chỉ áp dụng trong nhóm
    if (type !== 1 && type !== "Group") {
      // ThreadType.Group thường = 1, nhưng so sánh an toàn ở dưới bằng cách check threadId nhóm
    }

    const sub = (args[0] || "").toLowerCase();

    if (!sub || sub === "help") {
      return api.sendMessage(HELP, threadId, type);
    }

    // ---- Các lệnh KHÔNG cần quyền admin: chỉ xem ----
    if (sub === "words") {
      const config = moderation.getGroupConfig(threadId);
      return api.sendMessage(
        `📝 Danh sách từ cấm hiện tại:\n${config.badWords.join(", ") || "(trống)"}`,
        threadId,
        type
      );
    }

    // ---- Kiểm tra quyền: chỉ chủ nhóm / phó nhóm mới dùng được các lệnh dưới ----
    const allowed = await isGroupAdmin(api, threadId, senderId);
    if (!allowed) {
      return api.sendMessage("🚫 Bạn không có quyền dùng lệnh này (chỉ trưởng/phó nhóm).", threadId, type);
    }

    const targets = resolveTargets(message, args);

    // Không ai được kick/ban/gỡ quyền của chủ bot (owner)
    if (["kick", "ban", "deladmin"].includes(sub) && targets.some((uid) => permission.isOwner(uid))) {
      return api.sendMessage("🚫 Không thể thực hiện hành động này lên chủ bot (owner).", threadId, type);
    }

    switch (sub) {
      case "kick": {
        if (targets.length === 0) {
          return api.sendMessage("⚠️ Hãy @mention hoặc nhập id thành viên cần đuổi.", threadId, type);
        }
        const res = await api.removeUserFromGroup(targets, threadId);
        return api.sendMessage(
          res.errorMembers?.length
            ? `⚠️ Không thể đuổi: ${res.errorMembers.join(", ")}`
            : "✅ Đã đuổi thành viên khỏi nhóm.",
          threadId,
          type
        );
      }

      case "ban": {
        if (targets.length === 0) {
          return api.sendMessage("⚠️ Hãy @mention hoặc nhập id thành viên cần ban.", threadId, type);
        }
        await api.removeUserFromGroup(targets, threadId).catch(() => {});
        await api.addGroupBlockedMember(targets, threadId);
        return api.sendMessage("✅ Đã ban thành viên (đuổi + chặn vào lại).", threadId, type);
      }

      case "unban": {
        if (targets.length === 0) {
          return api.sendMessage("⚠️ Hãy @mention hoặc nhập id thành viên cần unban.", threadId, type);
        }
        await api.removeGroupBlockedMember(targets, threadId);
        return api.sendMessage("✅ Đã bỏ chặn thành viên.", threadId, type);
      }

      case "addadmin": {
        if (targets.length === 0) {
          return api.sendMessage("⚠️ Hãy @mention hoặc nhập id thành viên cần lên phó nhóm.", threadId, type);
        }
        await api.addGroupDeputy(targets, threadId);
        return api.sendMessage("✅ Đã thêm phó nhóm.", threadId, type);
      }

      case "deladmin": {
        if (targets.length === 0) {
          return api.sendMessage("⚠️ Hãy @mention hoặc nhập id thành viên cần gỡ phó nhóm.", threadId, type);
        }
        await api.removeGroupDeputy(targets, threadId);
        return api.sendMessage("✅ Đã gỡ phó nhóm.", threadId, type);
      }

      case "mute": {
        const on = (args[1] || "").toLowerCase() === "on";
        await api.updateGroupSettings({ lockSendMsg: on }, threadId);
        return api.sendMessage(`✅ Đã ${on ? "BẬT" : "TẮT"} chặn nhắn tin (chỉ admin chat).`, threadId, type);
      }

      case "approve": {
        const on = (args[1] || "").toLowerCase() === "on";
        await api.updateGroupSettings({ joinAppr: on }, threadId);
        return api.sendMessage(`✅ Đã ${on ? "BẬT" : "TẮT"} duyệt thành viên khi vào nhóm.`, threadId, type);
      }

      case "history": {
        const on = (args[1] || "").toLowerCase() === "on";
        await api.updateGroupSettings({ enableMsgHistory: on }, threadId);
        return api.sendMessage(`✅ Đã ${on ? "BẬT" : "TẮT"} xem lịch sử chat cho thành viên mới.`, threadId, type);
      }

      case "filter": {
        const arg1 = (args[1] || "").toLowerCase();

        // /manager filter mode ai|keyword
        if (arg1 === "mode") {
          const mode = (args[2] || "").toLowerCase();
          if (mode !== "ai" && mode !== "keyword") {
            return api.sendMessage("⚠️ Cú pháp: /manager filter mode ai|keyword", threadId, type);
          }
          moderation.setFilterMode(threadId, mode);
          return api.sendMessage(
            mode === "ai"
              ? "✅ Đã chuyển kiểm duyệt sang chế độ AI (Claude tự phân tích ngữ cảnh)."
              : "✅ Đã chuyển kiểm duyệt sang chế độ từ khoá (keyword).",
            threadId,
            type
          );
        }

        const on = arg1 === "on";
        moderation.setFilter(threadId, on);
        return api.sendMessage(
          `✅ Đã ${on ? "BẬT" : "TẮT"} kiểm duyệt nội dung.`,
          threadId,
          type
        );
      }

      case "addword": {
        const word = args.slice(1).join(" ").trim();
        if (!word) return api.sendMessage("⚠️ Cú pháp: /manager addword <từ>", threadId, type);
        moderation.addBadWord(threadId, word);
        return api.sendMessage(`✅ Đã thêm từ cấm: "${word}"`, threadId, type);
      }

      case "delword": {
        const word = args.slice(1).join(" ").trim();
        if (!word) return api.sendMessage("⚠️ Cú pháp: /manager delword <từ>", threadId, type);
        moderation.removeBadWord(threadId, word);
        return api.sendMessage(`✅ Đã xoá từ cấm: "${word}"`, threadId, type);
      }

      case "antilink": {
        const on = (args[1] || "").toLowerCase() === "on";
        moderation.setAntiLink(threadId, on);
        return api.sendMessage(
          `✅ Đã ${on ? "BẬT" : "TẮT"} chặn link trong nhóm (chặn TẤT CẢ link, không ngoại lệ).`,
          threadId,
          type
        );
      }

      case "antinuke": {
        const arg1 = (args[1] || "").toLowerCase();

        if (arg1 === "threshold") {
          const n = parseInt(args[2], 10);
          if (!n || n < 1) {
            return api.sendMessage("⚠️ Cú pháp: /manager antinuke threshold <số>", threadId, type);
          }
          antiNuke.setThreshold(threadId, n);
          return api.sendMessage(`✅ Đã đặt ngưỡng anti-nuke: ${n} hành động nguy hiểm.`, threadId, type);
        }

        const on = arg1 === "on";
        antiNuke.setEnabled(threadId, on);
        return api.sendMessage(
          `✅ Đã ${on ? "BẬT" : "TẮT"} chống nuke nhóm (tự tước quyền + đuổi kẻ kick/ban dồn dập).`,
          threadId,
          type
        );
      }

      case "antiflood": {
        const arg1 = (args[1] || "").toLowerCase();

        if (arg1 === "threshold") {
          const n = parseInt(args[2], 10);
          if (!n || n < 1) {
            return api.sendMessage("⚠️ Cú pháp: /manager antiflood threshold <số>", threadId, type);
          }
          antiFlood.setThreshold(threadId, n);
          return api.sendMessage(`✅ Đã đặt ngưỡng anti-flood: ${n} tin trong 8 giây.`, threadId, type);
        }

        const on = arg1 === "on";
        antiFlood.setEnabled(threadId, on);
        return api.sendMessage(`✅ Đã ${on ? "BẬT" : "TẮT"} chống spam tin liên tục (flood).`, threadId, type);
      }

      case "antisticker": {
        const on = (args[1] || "").toLowerCase() === "on";
        moderation.setAntiSticker(threadId, on);
        return api.sendMessage(`✅ Đã ${on ? "BẬT" : "TẮT"} chặn sticker trong nhóm.`, threadId, type);
      }

      case "antiimage": {
        const on = (args[1] || "").toLowerCase() === "on";
        moderation.setAntiImage(threadId, on);
        return api.sendMessage(`✅ Đã ${on ? "BẬT" : "TẮT"} chặn ảnh trong nhóm.`, threadId, type);
      }

      case "antirename": {
        const on = (args[1] || "").toLowerCase() === "on";
        antiRename.setEnabled(threadId, on);

        if (on) {
          // Lưu tên/avatar HIỆN TẠI làm bản gốc để khôi phục khi bị đổi trái phép
          try {
            const group = await getGroup(api, threadId);
            antiRename.setBaseline(threadId, group?.name, group?.fullAvt);
          } catch (err) {
            console.error("❌ Lỗi lấy thông tin nhóm để lưu baseline antirename:", err);
          }
        }

        return api.sendMessage(
          on
            ? `✅ Đã BẬT chống đổi tên/avatar trái phép. Đã lưu tên/avatar hiện tại làm bản gốc.`
            : "✅ Đã TẮT chống đổi tên/avatar trái phép.",
          threadId,
          type
        );
      }

      default:
        return api.sendMessage(HELP, threadId, type);
    }
  }
};
