function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h}h ${m}m ${s}s`;
}

export default {
  name: "uptime",
  category: "Quản trị",
  description: "Xem bot đã chạy bao lâu",

  async execute(api, message) {
    const threadId = message.threadId;
    const type = message.type;
    return api.sendMessage(`⏱️ Bot đã chạy: ${formatUptime(process.uptime())}`, threadId, type);
  }
};
