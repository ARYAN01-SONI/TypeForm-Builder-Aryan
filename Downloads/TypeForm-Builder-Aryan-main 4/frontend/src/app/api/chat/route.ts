import { NextResponse } from "next/server";

interface ChatHistoryItem {
  sender: "user" | "bot";
  text: string;
}

const SYSTEM_PROMPT = `You are Formflow AI, a smart, friendly, general-purpose and product-expert assistant inside Formflow (a conversational form & workflow builder).
You can answer ANY question the user asks — whether it's general knowledge, coding, writing, brainstorming, Hindi/Hinglish/English queries, OR Formflow features (Create, Design, Logic branching, Share links, QR codes, Voice input, Contacts, Pages, Research Flow, Paytm/UPI payments, Results & CSV export, API keys).
Keep responses clear, helpful, and concise. Match the user's language (English, Hindi, Hinglish, etc.).`;

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"] as const;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      message?: string;
      history?: ChatHistoryItem[];
      locale?: string;
    };
    const message = body.message?.trim();
    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({ reply: null, configured: false });
    }

    const contents = [
      ...(body.history ?? []).slice(-10).map((item) => ({
        role: item.sender === "user" ? "user" : "model",
        parts: [{ text: item.text }],
      })),
      {
        role: "user",
        parts: [{ text: message }],
      },
    ];

    const localeHint = body.locale ? `Preferred UI locale: ${body.locale}.` : "";

    for (const model of GEMINI_MODELS) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: `${SYSTEM_PROMPT}\n${localeHint}`.trim() }],
            },
            contents,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 700,
            },
          }),
        },
      );

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
        if (reply) {
          return NextResponse.json({ reply, configured: true, model });
        }
      }
    }

    return NextResponse.json({ reply: null, configured: true });
  } catch {
    return NextResponse.json({ reply: null, configured: false });
  }
}
