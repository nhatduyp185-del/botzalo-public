export default {
  name: "time",
  category: "Tiện ích",
  description: "Xem giờ hiện tại: !time (mặc định giờ Việt Nam)",

  async execute(api, message) {
    const threadId = message.threadId;
    const type = message.type;

    const now = new Date().toLocaleString("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      dateStyle: "full",
      timeStyle: "medium"
    });

    return api.sendMessage(`🕐 Giờ hiện tại (Việt Nam):\n${now}`, threadId, type);
  }
};
