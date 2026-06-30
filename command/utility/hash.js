import crypto from "crypto";

const SUPPORTED = ["md5", "sha1", "sha256", "sha512"];

export default {
  name: "hash",
  category: "Tiện ích",
  description: "Tạo hash từ text: !hash <md5|sha1|sha256|sha512> <text>",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;

    const algo = (args[0] || "").toLowerCase();
    const text = args.slice(1).join(" ");

    if (!SUPPORTED.includes(algo) || !text) {
      return api.sendMessage(`⚠️ Cú pháp: !hash <${SUPPORTED.join("|")}> <text>`, threadId, type);
    }

    const result = crypto.createHash(algo).update(text, "utf-8").digest("hex");
    return api.sendMessage(`🔐 ${algo.toUpperCase()}:\n${result}`, threadId, type);
  }
};
