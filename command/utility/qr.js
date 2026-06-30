// import fs from "fs";
// import os from "os";
// import path from "path";

// export default {
//   name: "qr",
//   category: "Tiện ích",
//   description: "Tạo mã QR từ text/link: !qr <nội dung>",

//   async execute(api, message, args) {
//     const threadId = message.threadId;
//     const type = message.type;
//     const text = args.join(" ");

//     if (!text) {
//       return api.sendMessage("⚠️ Cú pháp: !qr <nội dung>", threadId, type);
//     }

//     const url = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(text)}`;
//     const tmpFile = path.join(os.tmpdir(), `qr_${Date.now()}.png`);

//     try {
//       const response = await fetch(url);
//       if (!response.ok) throw new Error(`Tải ảnh QR lỗi: ${response.status}`);

//       const buffer = Buffer.from(await response.arrayBuffer());
//       fs.writeFileSync(tmpFile, buffer);

//       await api.sendMessage(
//         {
//           msg: `🔳 Mã QR cho: ${text}`,
//           // attachments: tmpFile
//           attachments: [fs.createReadStream(tmpFile)]
//         },
//         threadId,
//         type
//       );
//     } catch (err) {
//       console.error("❌ Lỗi tạo/gửi QR:", err);
//       await api.sendMessage(`❌ Không tạo được mã QR. Link dự phòng: ${url}`, threadId, type);
//     } finally {
//       fs.unlink(tmpFile, () => {}); // dọn file tạm, không cần chờ kết quả
//     }
//   }
// };


import fs from "fs";
import path from "path";

export default {
  name: "qr",
  category: "Tiện ích",
  description: "Tạo mã QR từ text/link: !qr <nội dung>",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const text = args.join(" ");

    if (!text) {
      return api.sendMessage(
        "⚠️ Cú pháp: !qr <nội dung>",
        threadId,
        type
      );
    }

    const pictureDir = "D:\\botzalo\\zalo_bot_framework\\pictures";

    // Tạo thư mục nếu chưa có
    if (!fs.existsSync(pictureDir)) {
      fs.mkdirSync(pictureDir, { recursive: true });
    }

    const now = new Date();

    const fileName = `QR_${
      now.getFullYear()
    }${String(now.getMonth() + 1).padStart(2, "0")}${String(
      now.getDate()
    ).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(
      now.getMinutes()
    ).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}.png`;

    const filePath = path.join(pictureDir, fileName);

    const url = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(
      text
    )}`;

    try {
      const res = await fetch(url);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const buffer = Buffer.from(await res.arrayBuffer());

      fs.writeFileSync(filePath, buffer);

      await api.sendMessage(
        {
          msg: `QR Code\n Đã lưu: ${fileName}`,
          attachments: [filePath]
        },
        threadId,
        type
      );

    } catch (err) {
      console.error("QR Error:", err);

      api.sendMessage(
        `❌ Không tạo được QR.\n\n${err.message}`,
        threadId,
        type
      );
    }
  }
};