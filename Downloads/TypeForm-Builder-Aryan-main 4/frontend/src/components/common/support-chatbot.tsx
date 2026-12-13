"use client";

import { CheckCircle2, Headphones, MessageCircle, Send, Sparkles, User, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { DEFAULT_USER, useAuthStore, useHydrated } from "@/lib/auth/auth-store";
import { useT, type Locale } from "@/lib/i18n/i18n-store";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  showEscalate?: boolean;
}

interface SupportTicket {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
}

const BOT_COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    tabAi: string;
    tabTeam: string;
    greeting: string;
    placeholder: string;
    quickChips: string[];
    escalateBtn: string;
    teamHeading: string;
    teamSub: string;
    nameLabel: string;
    emailLabel: string;
    topicLabel: string;
    msgLabel: string;
    submitTicket: string;
    ticketSent: string;
  }
> = {
  en: {
    title: "Formflow AI & Support",
    subtitle: "Instant answers · Escalate to team anytime",
    tabAi: "AI Assistant",
    tabTeam: "Contact Team",
    greeting:
      "Hi! I'm Formflow AI. Ask me about Preview, Public Links, Paytm/PhonePe UPI, AI form creation, or switch to Contact Team for human help.",
    placeholder: "Ask any question...",
    quickChips: ["How to preview?", "Paytm / UPI payment", "Public link", "Talk to team"],
    escalateBtn: "Contact our team",
    teamHeading: "Reach our support team",
    teamSub: "Can't find what you need? Send a message directly to our engineers.",
    nameLabel: "Your name",
    emailLabel: "Email address",
    topicLabel: "Topic",
    msgLabel: "How can we help?",
    submitTicket: "Send to team",
    ticketSent: "Ticket created! Our team will reply to your email shortly.",
  },
  hi: {
    title: "Formflow AI और सहायता",
    subtitle: "तुरंत जवाब · कभी भी टीम से जुड़ें",
    tabAi: "AI असिस्टेंट",
    tabTeam: "टीम से संपर्क",
    greeting:
      "नमस्ते! मैं Formflow AI हूँ। Preview, Public Link, Paytm/PhonePe UPI, या AI फ़ॉर्म के बारे में पूछें — या सीधे हमारी टीम को मैसेज भेजें।",
    placeholder: "अपना सवाल लिखें...",
    quickChips: ["Preview कैसे देखें?", "Paytm / UPI पेमेंट", "Public लिंक", "टीम से बात करें"],
    escalateBtn: "हमारी टीम से संपर्क करें",
    teamHeading: "सपोर्ट टीम को मैसेज भेजें",
    teamSub: "अगर जवाब नहीं मिला, तो हमारी टीम को सीधे लिखें।",
    nameLabel: "आपका नाम",
    emailLabel: "ईमेल",
    topicLabel: "विषय",
    msgLabel: "आपकी समस्या या सवाल",
    submitTicket: "टीम को भेजें",
    ticketSent: "टिकट बन गया! हमारी टीम जल्द आपसे संपर्क करेगी।",
  },
  es: {
    title: "Formflow IA y Soporte",
    subtitle: "Respuestas al instante · Contacto directo",
    tabAi: "Asistente IA",
    tabTeam: "Contactar equipo",
    greeting:
      "¡Hola! Soy Formflow IA. Pregúntame sobre vista previa, enlaces públicos, pagos UPI/tarjeta o contacta con nuestro equipo.",
    placeholder: "Escribe tu pregunta...",
    quickChips: ["¿Cómo previsualizar?", "Pagos UPI", "Enlace público", "Hablar con equipo"],
    escalateBtn: "Contactar al equipo",
    teamHeading: "Contacta a nuestro equipo",
    teamSub: "Envía tu consulta directamente a nuestro equipo de soporte.",
    nameLabel: "Tu nombre",
    emailLabel: "Correo electrónico",
    topicLabel: "Tema",
    msgLabel: "¿Cómo podemos ayudarte?",
    submitTicket: "Enviar al equipo",
    ticketSent: "¡Ticket enviado! Nuestro equipo te responderá pronto.",
  },
  fr: {
    title: "Formflow IA & Support",
    subtitle: "Réponses instantanées · Équipe disponible",
    tabAi: "Assistant IA",
    tabTeam: "Contacter l'équipe",
    greeting:
      "Bonjour ! Je suis Formflow IA. Posez vos questions sur l'aperçu, les liens publics, les paiements ou contactez notre équipe.",
    placeholder: "Posez votre question...",
    quickChips: ["Comment prévisualiser ?", "Paiements", "Lien public", "Contacter l'équipe"],
    escalateBtn: "Contacter notre équipe",
    teamHeading: "Écrire à notre équipe",
    teamSub: "Besoin d'aide humaine ? Envoyez un message à notre équipe.",
    nameLabel: "Votre nom",
    emailLabel: "E-mail",
    topicLabel: "Sujet",
    msgLabel: "Votre message",
    submitTicket: "Envoyer",
    ticketSent: "Demande envoyée ! Notre équipe vous répondra rapidement.",
  },
  de: {
    title: "Formflow KI & Support",
    subtitle: "Sofortige Hilfe · Direkt zum Team",
    tabAi: "KI-Assistent",
    tabTeam: "Team kontaktieren",
    greeting:
      "Hallo! Ich bin Formflow KI. Frag mich zu Vorschau, öffentlichen Links, Zahlungen oder schreibe unserem Team.",
    placeholder: "Frage eingeben...",
    quickChips: ["Vorschau öffnen?", "Zahlungen", "Öffentlicher Link", "Team kontaktieren"],
    escalateBtn: "Team kontaktieren",
    teamHeading: "Support-Team erreichen",
    teamSub: "Sende deine Anfrage direkt an unser Team.",
    nameLabel: "Name",
    emailLabel: "E-Mail",
    topicLabel: "Thema",
    msgLabel: "Wie können wir helfen?",
    submitTicket: "An Team senden",
    ticketSent: "Ticket erstellt! Unser Team meldet sich in Kürze.",
  },
  ja: {
    title: "Formflow AI & サポート",
    subtitle: "AIが即答 · チームへ直接連絡可能",
    tabAi: "AIアシスタント",
    tabTeam: "チームに連絡",
    greeting:
      "こんにちは！Formflow AIです。プレビュー、公開リンク、決済、AIフォーム作成について質問するか、サポートチームへご連絡ください。",
    placeholder: "質問を入力...",
    quickChips: ["プレビュー方法", "決済設定", "公開リンク", "チームに相談"],
    escalateBtn: "チームに問い合わせる",
    teamHeading: "サポートチームへ連絡",
    teamSub: "解決しない場合は、担当チームへ直接メッセージを送信できます。",
    nameLabel: "お名前",
    emailLabel: "メールアドレス",
    topicLabel: "トピック",
    msgLabel: "お問い合わせ内容",
    submitTicket: "送信する",
    ticketSent: "送信完了しました！担当チームより折り返しご連絡いたします。",
  },
  ar: {
    title: "مساعد Formflow والدعم",
    subtitle: "إجابات فورية · تواصل مع الفريق",
    tabAi: "المساعد الذكي",
    tabTeam: "تواصل مع الفريق",
    greeting:
      "مرحباً! أنا مساعد Formflow. اسألني عن المعاينة، الروابط العامة، الدفع، أو تواصل مباشرة مع فريق الدعم.",
    placeholder: "اكتب سؤالك...",
    quickChips: ["كيفية المعاينة؟", "الدفع", "الرابط العام", "تواصل مع الفريق"],
    escalateBtn: "تواصل مع فريقنا",
    teamHeading: "راسل فريق الدعم",
    teamSub: "هل تحتاج مساعدة إضافية؟ أرسل رسالة مباشرة لفريقنا.",
    nameLabel: "الاسم",
    emailLabel: "البريد الإلكتروني",
    topicLabel: "الموضوع",
    msgLabel: "كيف يمكننا مساعدتك؟",
    submitTicket: "إرسال للفريق",
    ticketSent: "تم إرسال رسالتك! سيتواصل معك فريقنا قريباً.",
  },
};

function generateBotReply(query: string, locale: Locale): { text: string; showEscalate: boolean } {
  const q = query.toLowerCase();

  if (
    q.includes("team") ||
    q.includes("human") ||
    q.includes("contact") ||
    q.includes("support") ||
    q.includes("agent") ||
    q.includes("baat") ||
    q.includes("madad") ||
    q.includes("टीम") ||
    q.includes("संपर्क")
  ) {
    return {
      text:
        locale === "hi"
          ? "ज़रूर! आप नीचे 'हमारी टीम से संपर्क करें' बटन दबाकर सीधे हमारे इंजीनियर्स को मैसेज भेज सकते हैं।"
          : "Sure thing! Tap 'Contact our team' below to send your query directly to our support engineers.",
      showEscalate: true,
    };
  }

  if (
    q.includes("preview") ||
    q.includes("देख") ||
    q.includes("प्रीव्यू") ||
    q.includes("vorschau") ||
    q.includes("プレビュー")
  ) {
    return {
      text:
        locale === "hi"
          ? "आप Workspace में किसी भी फ़ॉर्म के 'Preview' बटन पर क्लिक करके या Builder के ऊपर 'Preview' दबाकर Desktop और Mobile दोनों मोड में लाइव टेस्ट कर सकते हैं।"
          : "You can preview any Draft or Published form directly from Workspace (click 'Preview' on any row/card) or inside the Builder top bar. It supports Desktop, Mobile, and Restart!",
      showEscalate: false,
    };
  }

  if (
    q.includes("pay") ||
    q.includes("upi") ||
    q.includes("paytm") ||
    q.includes("phonepe") ||
    q.includes("gpay") ||
    q.includes("plan") ||
    q.includes("पेमेंट")
  ) {
    return {
      text:
        locale === "hi"
          ? "Formflow पूरी तरह मुफ़्त है — कोई प्लान या अपग्रेड नहीं। फ़ॉर्म के अंदर Payment सवाल जोड़ा जा सकता है।"
          : "Formflow is completely free: there are no plans or upgrades. You can add a Payment block inside any form to collect payments from respondents.",
      showEscalate: false,
    };
  }

  if (
    q.includes("link") ||
    q.includes("public") ||
    q.includes("share") ||
    q.includes("publish") ||
    q.includes("लिंक")
  ) {
    return {
      text:
        locale === "hi"
          ? "फ़ॉर्म को Publish करने के बाद Workspace में 'Open Link' बटन और Share टैब में QR कोड + पब्लिक URL (/to/slug) तुरंत मिल जाता है।"
          : "Once you publish a form, tap 'Open Link' in Workspace or open the Share tab for the instant public URL (/to/<slug>) and scannable QR code.",
      showEscalate: false,
    };
  }

  if (
    q.includes("lang") ||
    q.includes("hindi") ||
    q.includes("भाषा") ||
    q.includes("voice") ||
    q.includes("ai")
  ) {
    return {
      text:
        locale === "hi"
          ? "आप ऊपर दिए गए Language स्विचर से 7 भाषाएँ (English, हिन्दी, Español, Français, Deutsch, 日本語, العربية) चुन सकते हैं, और Workspace में 'Ask Formflow AI' से बोलकर या लिखकर फ़ॉर्म बना सकते हैं।"
          : "Use the language switcher to toggle between 7 languages (EN, HI, ES, FR, DE, JA, AR with RTL), and use 'Ask Formflow AI' in Workspace to generate forms via text or voice.",
      showEscalate: false,
    };
  }

  return {
    text:
      locale === "hi"
        ? "मैं Preview, Public Links, Paytm/UPI पेमेंट, AI फ़ॉर्म बिल्डर और Multi-Account Workspace में मदद कर सकता हूँ। अगर आपकी कोई खास समस्या है, तो सीधे हमारी टीम को भेजें:"
        : "I can help with Preview, Public Links, Paytm/PhonePe UPI, AI Form Builder, Languages, and Multi-Account Workspaces. Still need help? Reach our team directly:",
    showEscalate: true,
  };
}

export function SupportChatbot() {
  const { locale, meta } = useT();
  const copy = BOT_COPY[locale];
  const hydrated = useHydrated();
  const rawUser = useAuthStore((s) => s.user);
  const user = hydrated ? rawUser : DEFAULT_USER;

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"ai" | "team">("ai");
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", sender: "bot", text: copy.greeting },
  ]);

  // Contact team form state
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [topic, setTopic] = useState("General Query");
  const [ticketMsg, setTicketMsg] = useState("");
  const [submittedTicket, setSubmittedTicket] = useState<SupportTicket | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- re-localize the untouched greeting
    setMessages((prev) =>
      prev.length === 1 && prev[0]?.id === "welcome"
        ? [{ id: "welcome", sender: "bot", text: copy.greeting }]
        : prev,
    );
  }, [copy.greeting]);

  useEffect(() => {
    if (!hydrated) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill from the persisted profile
    setName(rawUser.name);
    setEmail(rawUser.email);
  }, [hydrated, rawUser.name, rawUser.email]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, tab]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || thinking) return;
    const userMsg: ChatMessage = { id: `u-${nextId.current++}`, sender: "user", text: clean };
    const historySnapshot = [...messages, userMsg];
    setMessages(historySnapshot);
    setInput("");
    setThinking(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          history: messages.map((m) => ({ sender: m.sender, text: m.text })),
          locale,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { reply?: string | null };
        if (data.reply) {
          setMessages((prev) => [
            ...prev,
            { id: `b-${nextId.current++}`, sender: "bot", text: data.reply! },
          ]);
          return;
        }
      }
    } catch {
      // fall back to local assistant
    } finally {
      setThinking(false);
    }

    const fallback = generateBotReply(clean, locale);
    setMessages((prev) => [
      ...prev,
      {
        id: `b-${nextId.current++}`,
        sender: "bot",
        text: fallback.text,
        showEscalate: fallback.showEscalate,
      },
    ]);
  };

  const handleSubmitTicket = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !ticketMsg.trim()) {
      toast.error("Please fill in your name, email, and message.");
      return;
    }
    const ticket: SupportTicket = {
      id: `FF-${Math.floor(1000 + Math.random() * 9000)}`,
      name: name.trim(),
      email: email.trim(),
      topic,
      message: ticketMsg.trim(),
      createdAt: new Date().toISOString(),
    };
    try {
      const prev = JSON.parse(localStorage.getItem("formflow-support-tickets") || "[]");
      localStorage.setItem("formflow-support-tickets", JSON.stringify([ticket, ...prev]));
    } catch {
      // ignore storage errors
    }
    setSubmittedTicket(ticket);
    setTicketMsg("");
    toast.success(`${copy.ticketSent} (#${ticket.id})`);
  };

  return (
    <div dir={meta.dir} className="fixed right-4 bottom-4 z-[90] sm:right-6 sm:bottom-6">
      {open && (
        <div className="mb-3 flex h-[480px] w-[min(92vw,370px)] flex-col overflow-hidden rounded-2xl border border-[#7C3AED]/25 bg-white text-[#191919] shadow-2xl">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#9333EA] px-4 py-3 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-xl bg-white/15 backdrop-blur-sm">
                  <Sparkles className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{copy.title}</p>
                  <p className="truncate text-[11px] text-white/80">{copy.subtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <LanguageSwitcher dark />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chatbot"
                  className="grid size-7 place-items-center rounded-lg bg-white/15 text-white transition hover:bg-white/25"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-black/20 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setTab("ai")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition",
                  tab === "ai"
                    ? "bg-white text-[#5B21B6] shadow-xs"
                    : "text-white/85 hover:text-white",
                )}
              >
                <Sparkles className="size-3.5" /> {copy.tabAi}
              </button>
              <button
                type="button"
                onClick={() => setTab("team")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition",
                  tab === "team"
                    ? "bg-white text-[#5B21B6] shadow-xs"
                    : "text-white/85 hover:text-white",
                )}
              >
                <Headphones className="size-3.5" /> {copy.tabTeam}
              </button>
            </div>
          </div>

          {tab === "ai" ? (
            <>
              {/* Messages */}
              <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-[#FAF8FF] p-3.5">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col gap-1.5",
                      msg.sender === "user" ? "items-end" : "items-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs",
                        msg.sender === "user"
                          ? "rounded-br-sm bg-[#7C3AED] text-white"
                          : "rounded-bl-sm border border-[#EDE9FE] bg-white text-[#191919]",
                      )}
                    >
                      {msg.text}
                    </div>
                    {msg.showEscalate && (
                      <button
                        type="button"
                        onClick={() => setTab("team")}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#7C3AED]/30 bg-[#F5F3FF] px-3 py-1 text-[11px] font-semibold text-[#6D28D9] transition hover:bg-[#EDE9FE]"
                      >
                        <Headphones className="size-3" /> {copy.escalateBtn}
                      </button>
                    )}
                  </div>
                ))}
                {thinking && (
                  <div className="flex items-start">
                    <div className="rounded-2xl rounded-bl-sm border border-[#EDE9FE] bg-white px-3.5 py-2.5 text-xs text-[#737373] shadow-2xs">
                      <span className="inline-flex items-center gap-1">
                        <span className="size-1.5 animate-bounce rounded-full bg-[#7C3AED]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-[#7C3AED] [animation-delay:120ms]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-[#7C3AED] [animation-delay:240ms]" />
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Chips */}
              <div className="flex gap-1.5 overflow-x-auto border-t border-[#EDE9FE] bg-white px-3 py-2">
                {copy.quickChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      if (
                        chip.toLowerCase().includes("team") ||
                        chip.includes("टीम") ||
                        chip.includes("equipo") ||
                        chip.includes("équipe") ||
                        chip.includes("チーム") ||
                        chip.includes("الفريق")
                      ) {
                        setTab("team");
                      } else {
                        void sendMessage(chip);
                      }
                    }}
                    className="shrink-0 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-1 text-[11px] font-medium text-[#5B21B6] transition hover:bg-[#EDE9FE]"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(input);
                }}
                className="flex items-center gap-2 border-t border-[#E5E5E5] bg-white p-2.5"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={copy.placeholder}
                  className="h-9 flex-1 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 text-xs outline-none focus:border-[#7C3AED]"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || thinking}
                  aria-label="Send message"
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#7C3AED] text-white transition hover:bg-[#6D28D9] disabled:opacity-40"
                >
                  <Send className="size-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto bg-[#FAF8FF] p-4">
              {submittedTicket ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <span className="grid size-12 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
                    <CheckCircle2 className="size-6" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#191919]">
                      Ticket #{submittedTicket.id}
                    </p>
                    <p className="mt-1 text-xs text-[#525252]">{copy.ticketSent}</p>
                  </div>
                  <div className="w-full rounded-xl border border-[#E5E5E5] bg-white p-3 text-left text-[11px] text-[#525252]">
                    <p>
                      <strong>Topic:</strong> {submittedTicket.topic}
                    </p>
                    <p className="mt-1 truncate">
                      <strong>Email:</strong> {submittedTicket.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedTicket(null);
                      setTab("ai");
                    }}
                    className="mt-1 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                  >
                    {copy.tabAi}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitTicket} className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#191919]">{copy.teamHeading}</h3>
                    <p className="mt-0.5 text-[11px] text-[#525252]">{copy.teamSub}</p>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#525252]">
                      {copy.nameLabel}
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8A8A8A]" />
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-white pr-3 pl-8 text-xs outline-none focus:border-[#7C3AED]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#525252]">
                      {copy.emailLabel}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-xs outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#525252]">
                      {copy.topicLabel}
                    </label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-white px-2.5 text-xs outline-none focus:border-[#7C3AED]"
                    >
                      <option>General Query</option>
                      <option>Preview / Technical Bug</option>
                      <option>Billing &amp; Paytm / UPI</option>
                      <option>Custom / Enterprise</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#525252]">
                      {copy.msgLabel}
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={ticketMsg}
                      onChange={(e) => setTicketMsg(e.target.value)}
                      className="w-full rounded-lg border border-[#E5E5E5] bg-white p-2.5 text-xs outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#7C3AED] text-xs font-semibold text-white transition hover:bg-[#6D28D9]"
                  >
                    <Send className="size-3.5" /> {copy.submitTicket}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open Formflow AI and Support Chat"
        className="group flex items-center gap-2 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#9333EA] px-4 py-3 text-xs font-semibold text-white shadow-xl shadow-purple-900/25 transition hover:scale-[1.03] active:scale-[0.98]"
      >
        <span className="relative flex size-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
        </span>
        <MessageCircle className="size-4" />
        <span className="hidden sm:inline">{open ? "Close" : "AI Help & Team"}</span>
      </button>
    </div>
  );
}
