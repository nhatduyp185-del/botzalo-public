export default {
  name: "info",
  category: "Quản trị",
  description: "Xem thông tin về bot",

  async execute(api, message) {
    const threadId = message.threadId;
    const type = message.type;

    const info = `THÔNG TIN BOT
Node.js: ${process.version}
Nền tảng: ${process.platform}
RAM dùng: ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB`;

    return api.sendMessage(info, threadId, type);
  }
};
