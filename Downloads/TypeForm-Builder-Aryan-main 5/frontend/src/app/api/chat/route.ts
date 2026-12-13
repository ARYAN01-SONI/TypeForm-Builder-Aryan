import { NextResponse } from "next/server";

interface ChatHistoryItem {
  sender: "user" | "bot";
  text: string;
}

const SYSTEM_PROMPT = `You are Formflow AI, a helpful, smart, and concise assistant built into Formflow (a Typeform-grade conversational form & workflow builder).
You can answer ANY question the user asks — whether it's about Formflow features (Create, Design, Logic branching, Share links, QR codes, Voice input, Contacts, Pages, Research Flow, Paytm/UPI payments, Results & CSV export, API keys) OR general questions, coding, copywriting, form question ideas, or troubleshooting.
Keep answers clear, friendly, and practical. Reply in the user's language (or the requested locale if specified).`;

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

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ reply: null, configured: false });
    }

    const contents = [
      ...(body.history ?? []).slice(-8).map((item) => ({
        role: item.sender === "user" ? "user" : "model",
        parts: [{ text: item.text }],
      })),
      {
        role: "user",
        parts: [{ text: message }],
      },
    ];

    const localeHint = body.locale ? `Preferred UI locale: ${body.locale}.` : "";

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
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
            maxOutputTokens: 512,
          },
        }),
      },
    );

    if (!res.ok) {
      return NextResponse.json({ reply: null, configured: true, status: res.status });
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;

    return NextResponse.json({ reply, configured: true });
  } catch {
    return NextResponse.json({ reply: null, configured: false });
  }
}
