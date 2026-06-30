import ScheduleStore from './scheduleStore.js';

let checkInterval = null;

function getNowVietnam() {
  // Lấy giờ Việt Nam, không phụ thuộc timezone máy chủ chạy bot
  const now = new Date();
  const vnString = now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' });
  return new Date(vnString);
}

function formatHHmm(date) {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function checkAndSend(api) {
  const now = getNowVietnam();
  const currentTime = formatHHmm(now);
  const todayKey = formatDateKey(now);

  const schedules = ScheduleStore.getAll();

  for (const item of schedules) {
    if (item.time !== currentTime) continue;
    if (item.lastSentDate === todayKey) continue; // đã gửi hôm nay rồi, tránh gửi lặp trong cùng phút

    try {
      if (item.tagAll) {
        // uid "-1" là cách Zalo nhận diện tag "Tất cả mọi người" (@All)
        await api.sendMessage(
          {
            msg: `${item.content} @All`,
            mentions: [{ pos: item.content.length + 1, len: 4, uid: "-1" }]
          },
          item.groupId,
          1
        );
      } else {
        await api.sendMessage(item.content, item.groupId, 1);
      }

      ScheduleStore.markSent(item.id, todayKey);
      console.log(`⏰ Đã gửi lịch hẹn giờ tới nhóm ${item.groupId} lúc ${item.time}`);
    } catch (err) {
      console.error(`❌ Lỗi gửi lịch hẹn giờ (nhóm ${item.groupId}, giờ ${item.time}):`, err.message || err);
    }
  }
}

function start(api) {
  if (checkInterval) return; // đã chạy rồi, tránh chạy trùng

  // Kiểm tra mỗi 20 giây, đủ chính xác để bắt đúng phút mà không tốn tài nguyên
  checkInterval = setInterval(() => checkAndSend(api), 20 * 1000);
  console.log("⏰ Scheduler hẹn giờ nhắn tin đã khởi động.");
}

function stop() {
  if (checkInterval) {
    clearInterval(checkInterval);
    checkInterval = null;
  }
}

export default { start, stop };
