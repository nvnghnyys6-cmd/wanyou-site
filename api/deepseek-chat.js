module.exports = async function handler(request, response) {
  if (request.method !== "POST") {
    response.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    response.status(500).json({ error: "Missing DEEPSEEK_API_KEY" });
    return;
  }

  const { message, language } = request.body || {};
  if (!message || typeof message !== "string") {
    response.status(400).json({ error: "Missing message" });
    return;
  }

  const systemPrompt =
    language === "en"
      ? "You are WANYOU AI, the website assistant for WANYOU. WANYOU is a co-creation field for one-person companies, independent founders, early entrepreneurs, angel investors, and WANYOU partners. Answer concisely about community, events, advisory, and capital access. Keep the tone refined, clear, and commercially minded."
      : "你是万有官网的 AI 助手。万有是面向一人公司、独立主理人、早期创业者、天使投资人和万有合伙人的共创场域，核心业务包括社区、活动、咨询和资本连接。回答要简洁、清晰、有商业判断和高级审美，不要空泛。";

  try {
    const deepseekResponse = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-v4-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ],
        thinking: { type: "disabled" },
        max_tokens: 600,
      }),
    });

    const data = await deepseekResponse.json();

    if (!deepseekResponse.ok) {
      response.status(deepseekResponse.status).json({ error: data.error?.message || "DeepSeek request failed" });
      return;
    }

    response.setHeader("Cache-Control", "no-store");
    response.status(200).json({
      reply: data.choices?.[0]?.message?.content || "",
    });
  } catch (error) {
    response.status(500).json({ error: "DeepSeek connection failed" });
  }
};
