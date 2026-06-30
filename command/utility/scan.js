// import fs from "fs";
// import path from "path";
// import axios from "axios";
// import Jimp from "jimp";
// import QrCode from "qrcode-reader";
// import { isGroupAdmin } from "../../utils/groupHelper.js";

// export default {
//     name: "scan",
//     category: "Tiện ích",
//     adminOnly: false,
//     description: "Đọc nội dung từ mã QR",
//     async execute(api, message) {    
//         console.log(JSON.stringify(message, null, 2));

//         const threadId = message.threadId;
//         const type = message.type;

//         // Lấy URL ảnh (tùy cấu trúc message của zca-js)
//         // const imgUrl =
//         //     message.data?.quote?.attachments?.[0]?.hdUrl ||
//         //     message.data?.quote?.attachments?.[0]?.url ||
//         //     message.data?.attachments?.[0]?.hdUrl ||
//         //     message.data?.attachments?.[0]?.url;
//         let imgUrl = null;

//         try {
//             const attach = JSON.parse(message.data?.quote?.attach || "{}");

//             imgUrl =
//                 attach.hdUrl ||
//                 attach.oriUrl ||
//                 attach.normalUrl ||
//                 attach.thumbUrl ||
//                 attach.href;
//         } catch (e) {
//             console.error("Parse attach error:", e);
//         }
//         if (!imgUrl) {
//             return api.sendMessage(
//                 "⚠️ Reply vào ảnh QR rồi dùng !scanqr",
//                 threadId,
//                 type
//             );
//         }
//         console.log("QR URL:", imgUrl);
//         const file = path.join(process.cwd(), "pictures", `scan_${Date.now()}.png`);

//         try {
//             const { data } = await axios.get(imgUrl, {
//                 responseType: "arraybuffer"
//             });

//             fs.writeFileSync(file, data);

//             const image = await Jimp.read(file);

//             const qr = new QrCode();

//             qr.callback = (err, value) => {
//                 fs.unlink(file, () => {});

//                 if (err || !value) {
//                     return api.sendMessage(
//                         "❌ Không phát hiện mã QR.",
//                         threadId,
//                         type
//                     );
//                 }

//                 api.sendMessage(
// `📷 Kết quả Scan QR

// ${value.result}`,
//                     threadId,
//                     type
//                 );
//             };

//             qr.decode(image.bitmap);

//         } catch (err) {
//             console.error(err);

//             if (fs.existsSync(file))
//                 fs.unlinkSync(file);

//             api.sendMessage(
//                 "❌ Không thể đọc QR.",
//                 threadId,
//                 type
//             );
//         }
//     }
// };

import fs from "fs";
import path from "path";
import axios from "axios";
import sharp from "sharp";
import jsQR from "jsqr";

export default {
    name: "scan",
    category: "Tiện ích",
    description: "Quét mã QR",

    async execute(api, message) {
        const threadId = message.threadId;
        const type = message.type;

        let imgUrl = null;

        try {
            const attach = JSON.parse(message.data?.quote?.attach || "{}");

            imgUrl =
                attach.hdUrl ||
                attach.oriUrl ||
                attach.normalUrl ||
                attach.thumbUrl;
        } catch {}

        if (!imgUrl) {
            return api.sendMessage(
                "⚠️ Hãy reply vào ảnh QR rồi dùng !scan",
                threadId,
                type
            );
        }

        try {
            const { data } = await axios.get(imgUrl, {
                responseType: "arraybuffer"
            });

            const image = sharp(Buffer.from(data));

            const {
                data: pixels,
                info
            } = await image
                .ensureAlpha()
                .raw()
                .toBuffer({ resolveWithObject: true });

            const code = jsQR(
                new Uint8ClampedArray(pixels),
                info.width,
                info.height
            );

            if (!code) {
                return api.sendMessage(
                    "❌ Không tìm thấy mã QR.",
                    threadId,
                    type
                );
            }

            api.sendMessage(
`SCAN QR

${code.data}`,
                threadId,
                type
            );

        } catch (err) {
            console.error(err);

            api.sendMessage(
                "❌ Không đọc được QR.",
                threadId,
                type
            );
        }
    }
};