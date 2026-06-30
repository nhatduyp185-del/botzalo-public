import axios from "axios";
import { isGroupAdmin } from "../utils/groupHelper.js";

const API_KEYS = (process.env.EMAILABLE_KEYS || "")
    .split(",")
    .map(k => k.trim())
    .filter(Boolean);

export default {
    name: "live",
    category: "Tiện ích",
    adminOnly: true,
    description: "Kiểm tra trạng thái email",

    async execute(api, message, args) {
        const threadId = message.threadId;
        const type = message.type;
        const senderId = message.data?.uidFrom;

        if (!(await isGroupAdmin(api, threadId, senderId))) {
            return api.sendMessage(
                "🚫 Bạn không có quyền sử dụng lệnh này.",
                threadId,
                type
            );
        }

        if (!API_KEYS.length) {
            return api.sendMessage(
                "❌ Chưa cấu hình EMAILABLE_KEYS trong file .env",
                threadId,
                type
            );
        }

        const emails = args
            .join(" ")
            .split(/[\s,]+/)
            .map(e => e.trim().toLowerCase())
            .filter(Boolean);

        if (!emails.length) {
            return api.sendMessage(
                "⚠️ Cú pháp:\n!live email1@gmail.com email2@gmail.com ...",
                threadId,
                type
            );
        }

        if (emails.length > 100) {
            return api.sendMessage(
                "❌ Chỉ được kiểm tra tối đa 100 email mỗi lần.",
                threadId,
                type
            );
        }

        await api.sendMessage(
            `⏳ Đang kiểm tra ${emails.length} email...`,
            threadId,
            type
        );

        let live = 0;
        let die = 0;
        let risky = 0;
        let unknown = 0;

        const results = [];

        await Promise.all(
            emails.map(async (email, index) => {

                const apiKey = API_KEYS[index % API_KEYS.length];

                let icon = "[..]";
                let text = "UNKNOWN";

                try {

                    const { data } = await axios.get(
                        "https://api.emailable.com/v1/verify",
                        {
                            params: {
                                email,
                                api_key: apiKey
                            },
                            timeout: 15000
                        }
                    );

                    switch (data.state) {

                        case "deliverable":
                            icon = "[OK]";
                            text = "LIVE";
                            live++;
                            break;

                        case "undeliverable":
                            icon = "[NO]";
                            text = "DIE";
                            die++;
                            break;

                        case "risky":
                            icon = "[!!]";
                            text = "RISKY";
                            risky++;
                            break;

                        default:
                            icon = "[..]";
                            text = "UNKNOWN";
                            unknown++;
                            break;
                    }

                    results.push({
                        order:
                            text === "LIVE"
                                ? 0
                                : text === "DIE"
                                ? 1
                                : text === "RISKY"
                                ? 2
                                : 3,

                        text: `${icon} ${email}\n   └ ${text} | Score: ${data.score ?? "N/A"}`
                    });

                } catch (err) {

                    unknown++;

                    results.push({
                        order: 3,
                        text: `[..] ${email}\n   └ API Error`
                    });

                    console.error(err?.response?.data || err.message);

                }

            })
        );

        results.sort((a, b) => a.order - b.order);

        await api.sendMessage(
`📧 EMAIL CHECK

📨 Tổng kiểm tra : ${emails.length}

[OK] LIVE      : ${live}
[NO] DIE       : ${die}
[!!] RISKY     : ${risky}
[..] UNKNOWN   : ${unknown}

━━━━━━━━━━━━━━━━━━━━

${results.map(r => r.text).join("\n\n")}`,
            threadId,
            type
        );
    },
};