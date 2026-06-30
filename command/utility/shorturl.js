export default {
  name: "shorturl",
  category: "Tiện ích",
  description: "Rút gọn link: !shorturl <link>",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const longUrl = args[0];

    if (!longUrl || !/^https?:\/\//i.test(longUrl)) {
      return api.sendMessage("⚠️ Cú pháp: !shorturl <link> (link phải bắt đầu bằng http:// hoặc https://)", threadId, type);
    }

    try {
      const apiUrl = `https://is.gd/create.php?format=simple&url=${encodeURIComponent(longUrl)}`;
      const response = await fetch(apiUrl);
      const result = await response.text();

      if (!response.ok || result.startsWith("Error")) {
        throw new Error(result);
      }

      return api.sendMessage(`🔗 Link rút gọn: ${result.trim()}`, threadId, type);
    } catch (err) {
      console.error("❌ Lỗi rút gọn link:", err);
      return api.sendMessage("❌ Không rút gọn được link (link có thể không hợp lệ).", threadId, type);
    }
  }
};
