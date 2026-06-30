export default {
  name: "ping",
  category: "Quản trị",
  description: "Kiểm tra bot còn sống không",

  /**
   * @param {object} api - instance api trả về từ client.login()
   * @param {object} message - object message nhận từ listener
   */
  async execute(api, message) {
    const threadId = message.threadId;
    const type = message.type;
    const start = Date.now();

    await api.sendMessage("🏓 Pong!", threadId, type);

    const ping = Date.now() - start;
    await api.sendMessage(`⏱️ Phản hồi sau ${ping}ms`, threadId, type);
  }
};
