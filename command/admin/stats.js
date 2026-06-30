export default {
  name: "stats",
  category: "Quản trị",
  description: "Xem số liệu thống kê bot",

  async execute(api, message, args, commands) {
    const threadId = message.threadId;
    const type = message.type;

    const stats = `📊 THỐNG KÊ BOT
Số lệnh đã load: ${commands?.size || 0}
RAM dùng: ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB
Uptime: ${Math.floor(process.uptime() / 60)} phút`;

    return api.sendMessage(stats, threadId, type);
  }
};
