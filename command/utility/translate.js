export default {
  name: "translate",
  category: "Tiện ích",
  description: "Dịch văn bản: !translate <mã ngôn ngữ đích> <nội dung> (vd: !translate en xin chào)",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;

    const targetLang = args[0];
    const text = args.slice(1).join(" ");

    if (!targetLang || !text) {
      return api.sendMessage(
        "⚠️ Cú pháp: !translate <mã ngôn ngữ đích> <nội dung>\nVí dụ: !translate en xin chào (dịch sang tiếng Anh)",
        threadId,
        type
      );
    }

    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
        targetLang
      )}&dt=t&q=${encodeURIComponent(text)}`;

      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const translated = data?.[0]?.map((seg) => seg[0]).join("") || "";

      if (!translated) throw new Error("Không có kết quả dịch");

      return api.sendMessage(`🌐 Bản dịch (${targetLang}):\n${translated}`, threadId, type);
    } catch (err) {
      console.error("❌ Lỗi dịch:", err);
      return api.sendMessage("❌ Không dịch được (dịch vụ có thể đang bận, thử lại sau).", threadId, type);
    }
  }
};
