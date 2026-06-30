const WEATHER_CODE = {
  0: "Trời quang",
  1: "Phần lớn quang đãng",
  2: "Có mây rải rác",
  3: "Nhiều mây",
  45: "Sương mù",
  48: "Sương mù đóng băng",
  51: "Mưa phùn nhẹ",
  53: "Mưa phùn",
  55: "Mưa phùn dày",
  61: "Mưa nhẹ",
  63: "Mưa vừa",
  65: "Mưa to",
  71: "Tuyết nhẹ",
  80: "Mưa rào nhẹ",
  81: "Mưa rào vừa",
  82: "Mưa rào to",
  95: "Giông bão",
  96: "Giông kèm mưa đá nhẹ",
  99: "Giông kèm mưa đá to"
};

export default {
  name: "weather",
  category: "Tiện ích",
  description: "Xem thời tiết: !weather <tên thành phố> (vd: !weather Ha Noi)",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const cityName = args.join(" ");

    if (!cityName) {
      return api.sendMessage("⚠️ Cú pháp: !weather <tên thành phố> (vd: !weather Ha Noi)", threadId, type);
    }

    try {
      // Bước 1: tìm toạ độ thành phố (geocoding, miễn phí, không cần key)
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=vi`
      );
      const geoData = await geoRes.json();
      const place = geoData?.results?.[0];

      if (!place) {
        return api.sendMessage(`❌ Không tìm thấy thành phố "${cityName}".`, threadId, type);
      }

      // Bước 2: lấy thời tiết hiện tại theo toạ độ
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`
      );
      const weatherData = await weatherRes.json();
      const cur = weatherData?.current;

      if (!cur) throw new Error("Không lấy được dữ liệu thời tiết");

      const desc = WEATHER_CODE[cur.weather_code] || "Không rõ";

      return api.sendMessage(
        `🌤️ Thời tiết tại ${place.name}${place.country ? ", " + place.country : ""}:\n` +
          `Nhiệt độ: ${cur.temperature_2m}°C\n` +
          `Tình trạng: ${desc}\n` +
          `Độ ẩm: ${cur.relative_humidity_2m}%\n` +
          `Gió: ${cur.wind_speed_10m} km/h`,
        threadId,
        type
      );
    } catch (err) {
      console.error("❌ Lỗi lấy thời tiết:", err);
      return api.sendMessage("❌ Không lấy được dữ liệu thời tiết, thử lại sau.", threadId, type);
    }
  }
};
