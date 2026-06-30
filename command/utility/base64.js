export default {
  name: "base64",
  category: "Tiện ích",
  description: "Mã hoá/giải mã Base64: !base64 encode <text> hoặc !base64 decode <text>",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;

    const mode = (args[0] || "").toLowerCase();
    const text = args.slice(1).join(" ");

    if ((mode !== "encode" && mode !== "decode") || !text) {
      return api.sendMessage("⚠️ Cú pháp: !base64 encode <text> hoặc !base64 decode <text>", threadId, type);
    }

    try {
      const result =
        mode === "encode"
          ? Buffer.from(text, "utf-8").toString("base64")
          : Buffer.from(text, "base64").toString("utf-8");

      return api.sendMessage(`📦 Kết quả:\n${result}`, threadId, type);
    } catch (err) {
      return api.sendMessage("❌ Không thể xử lý (dữ liệu base64 không hợp lệ?).", threadId, type);
    }
  }
};
