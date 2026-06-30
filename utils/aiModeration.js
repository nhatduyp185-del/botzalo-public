const ANTHROPIC_MODEL = "claude-haiku-4-5-20251001";
const GROQ_MODEL = "llama-3.1-8b-instant"; // model free, rất nhanh trên Groq
const GEMINI_MODEL = "gemini-2.0-flash"; // model free, nhanh, hạn mức cao trên Gemini

const SYSTEM_PROMPT = `Bạn là bộ lọc kiểm duyệt nội dung cho 1 nhóm chat Zalo.
Nhiệm vụ: đọc 1 tin nhắn và xác định nó có VI PHẠM không.
Vi phạm gồm: chửi tục, xúc phạm/lăng mạ người khác, quấy rối, phân biệt đối xử, kích động bạo lực, spam quảng cáo/link rác, nội dung khiêu dâm.
KHÔNG tính là vi phạm: tranh luận bình thường, than phiền nhẹ, từ ngữ thân mật giữa bạn bè không mang tính xúc phạm.

CHỈ trả lời bằng JSON thuần, không thêm bất kỳ chữ nào khác, theo đúng format:
{"violation": true hoặc false, "reason": "lý do ngắn gọn bằng tiếng Việt, để trống nếu không vi phạm"}`;

function parseResult(raw) {
  const cleaned = (raw || "{}").replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned);
  return {
    violation: Boolean(parsed.violation),
    reason: parsed.reason || "vi phạm nội quy nhóm"
  };
}

async function callAnthropic(text) {
  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 200,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: text }]
    })
  });

  if (!response.ok) {
    throw new Error(`Anthropic API lỗi ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const raw = data?.content?.find((c) => c.type === "text")?.text;
  return parseResult(raw);
}

// Groq cung cấp API miễn phí (có giới hạn lượt/phút), tương thích chuẩn OpenAI
async function callGroq(text) {
  const GROQ_API_KEY = process.env.GROQ_API_KEY;
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      max_tokens: 200,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: text }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`Groq API lỗi ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const raw = data?.choices?.[0]?.message?.content;
  return parseResult(raw);
}

// Gemini cung cấp API miễn phí (hạn mức rất cao trên free tier)
async function callGemini(text) {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API lỗi ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return parseResult(raw);
}

/**
 * Gọi AI để kiểm tra 1 đoạn text có vi phạm nội quy không.
 * Tự chọn provider: ưu tiên Gemini (free, hạn mức cao) -> Anthropic -> Groq.
 * Trả về { violation: boolean, reason: string }
 * Nếu lỗi hoặc thiếu cả 3 API key sẽ trả về { violation: false, reason: "" } để không chặn nhầm.
 */
export async function checkViolationAI(text) {
  if (!text || typeof text !== "string" || !text.trim()) {
    return { violation: false, reason: "" };
  }

  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
  const GROQ_API_KEY = process.env.GROQ_API_KEY;

  if (!GEMINI_API_KEY && !ANTHROPIC_API_KEY && !GROQ_API_KEY) {
    console.error("⚠️ Thiếu GEMINI_API_KEY/ANTHROPIC_API_KEY/GROQ_API_KEY trong .env, bỏ qua kiểm duyệt AI.");
    return { violation: false, reason: "" };
  }

  try {
    if (GEMINI_API_KEY) return await callGemini(text);
    if (ANTHROPIC_API_KEY) return await callAnthropic(text);
    return await callGroq(text);
  } catch (err) {
    console.error("❌ Lỗi khi gọi AI kiểm duyệt:", err);
    return { violation: false, reason: "" };
  }
}

export default { checkViolationAI };
