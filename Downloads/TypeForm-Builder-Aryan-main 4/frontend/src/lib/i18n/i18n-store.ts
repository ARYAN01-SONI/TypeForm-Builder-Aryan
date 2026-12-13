"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Locale = "en" | "hi" | "es" | "fr" | "de" | "ja" | "ar";

export interface LocaleOption {
  code: Locale;
  label: string;
  native: string;
  flag: string;
  dir?: "ltr" | "rtl";
}

export const LOCALES: LocaleOption[] = [
  { code: "en", label: "English", native: "English", flag: "🇺🇸", dir: "ltr" },
  { code: "hi", label: "Hindi", native: "हिन्दी", flag: "🇮🇳", dir: "ltr" },
  { code: "es", label: "Spanish", native: "Español", flag: "🇪🇸", dir: "ltr" },
  { code: "fr", label: "French", native: "Français", flag: "🇫🇷", dir: "ltr" },
  { code: "de", label: "German", native: "Deutsch", flag: "🇩🇪", dir: "ltr" },
  { code: "ja", label: "Japanese", native: "日本語", flag: "🇯🇵", dir: "ltr" },
  { code: "ar", label: "Arabic", native: "العربية", flag: "🇸🇦", dir: "rtl" },
];

type Dict = {
  welcomeTitle: string;
  welcomeSub: string;
  welcomeSkip: string;
  heroBadge: string;
  heroTitleStart: string;
  heroTitleAccent: string;
  heroTitleEnd: string;
  heroDesc: string;
  ctaPrimary: string;
  ctaVideo: string;
  navTour: string;
  navFeatures: string;
  navTemplates: string;
  navLinked: string;
  login: string;
  getStarted: string;
  workspace: string;
  voiceOn: string;
  voiceOff: string;
  ok: string;
  submit: string;
  pressEnter: string;
  answeredOf: string;
};

const DICTIONARIES: Record<Locale, Dict> = {
  en: {
    welcomeTitle: "Welcome to Formflow",
    welcomeSub: "Forms people actually enjoy finishing — in every language.",
    welcomeSkip: "Enter experience",
    heroBadge: "Typeform-grade UI · Multi-language · Voice & QR",
    heroTitleStart: "Forms that feel like a ",
    heroTitleAccent: "conversation",
    heroTitleEnd: ", not an interrogation.",
    heroDesc:
      "Ask one thoughtful question at a time with frosted glass physics, hands-free voice answers, instant QR sharing, and live Slack & Google Sheets sync.",
    ctaPrimary: "Start building free",
    ctaVideo: "Watch product video",
    navTour: "Video Tour",
    navFeatures: "Features",
    navTemplates: "Templates",
    navLinked: "Linked Accounts",
    login: "Log in",
    getStarted: "Get started",
    workspace: "Workspace",
    voiceOn: "Voice On",
    voiceOff: "Voice",
    ok: "OK",
    submit: "Submit",
    pressEnter: "press Enter",
    answeredOf: "answered",
  },
  hi: {
    welcomeTitle: "Formflow में आपका स्वागत है",
    welcomeSub: "ऐसे फ़ॉर्म जिन्हें लोग सच में पूरा करना पसंद करते हैं — हर भाषा में।",
    welcomeSkip: "आगे बढ़ें",
    heroBadge: "Typeform जैसा UI · मल्टी-लैंग्वेज · वॉइस और QR",
    heroTitleStart: "ऐसे फ़ॉर्म जो ",
    heroTitleAccent: "बातचीत",
    heroTitleEnd: " जैसे लगें, पूछताछ जैसे नहीं।",
    heroDesc:
      "एक बार में एक सवाल पूछें — ग्लास एनीमेशन, वॉइस इनपुट, तुरंत QR शेयरिंग, पेमेंट और लाइव Slack व Google Sheets सिंक के साथ।",
    ctaPrimary: "मुफ़्त शुरू करें",
    ctaVideo: "प्रोडक्ट वीडियो देखें",
    navTour: "वीडियो टूर",
    navFeatures: "फ़ीचर्स",
    navTemplates: "टेम्पलेट्स",
    navLinked: "लिंक्ड अकाउंट्स",
    login: "लॉग इन",
    getStarted: "शुरू करें",
    workspace: "वर्कस्पेस",
    voiceOn: "वॉइस चालू",
    voiceOff: "वॉइस",
    ok: "ठीक है",
    submit: "सबमिट",
    pressEnter: "Enter दबाएं",
    answeredOf: "उत्तर दिए",
  },
  es: {
    welcomeTitle: "Bienvenido a Formflow",
    welcomeSub: "Formularios que la gente disfruta completar — en cualquier idioma.",
    welcomeSkip: "Entrar",
    heroBadge: "UI Conversacional · Multi-idioma · Voz y QR",
    heroTitleStart: "Formularios que se sienten como una ",
    heroTitleAccent: "conversación",
    heroTitleEnd: ", no un interrogatorio.",
    heroDesc:
      "Haz una pregunta a la vez con animaciones de cristal, respuestas por voz, códigos QR instantáneos y sincronización con Slack y Sheets.",
    ctaPrimary: "Empieza gratis",
    ctaVideo: "Ver video demo",
    navTour: "Video",
    navFeatures: "Funciones",
    navTemplates: "Plantillas",
    navLinked: "Cuentas",
    login: "Iniciar sesión",
    getStarted: "Comenzar",
    workspace: "Espacio",
    voiceOn: "Voz activa",
    voiceOff: "Voz",
    ok: "Aceptar",
    submit: "Enviar",
    pressEnter: "pulsa Enter",
    answeredOf: "respondidas",
  },
  fr: {
    welcomeTitle: "Bienvenue sur Formflow",
    welcomeSub: "Des formulaires agréables à remplir — dans toutes les langues.",
    welcomeSkip: "Découvrir",
    heroBadge: "UI Conversationnelle · Multilingue · Voix & QR",
    heroTitleStart: "Des formulaires qui ressemblent à une ",
    heroTitleAccent: "conversation",
    heroTitleEnd: ", pas un interrogatoire.",
    heroDesc:
      "Posez une question à la fois avec des transitions fluides, la saisie vocale, le partage par QR code et la synchro Slack & Sheets.",
    ctaPrimary: "Commencer gratuitement",
    ctaVideo: "Voir la vidéo",
    navTour: "Vidéo",
    navFeatures: "Fonctions",
    navTemplates: "Modèles",
    navLinked: "Comptes liés",
    login: "Connexion",
    getStarted: "Démarrer",
    workspace: "Espace",
    voiceOn: "Voix active",
    voiceOff: "Voix",
    ok: "OK",
    submit: "Envoyer",
    pressEnter: "appuyez sur Entrée",
    answeredOf: "répondues",
  },
  de: {
    welcomeTitle: "Willkommen bei Formflow",
    welcomeSub: "Formulare, die Menschen gerne ausfüllen — in jeder Sprache.",
    welcomeSkip: "Starten",
    heroBadge: "Konversationelle UI · Mehrsprachig · Sprache & QR",
    heroTitleStart: "Formulare, die sich wie ein ",
    heroTitleAccent: "Gespräch",
    heroTitleEnd: " anfühlen, nicht wie ein Verhör.",
    heroDesc:
      "Stellen Sie eine Frage nach der anderen mit Glas-Animationen, Spracheingabe, QR-Code-Sharing und Slack- & Sheets-Integration.",
    ctaPrimary: "Kostenlos starten",
    ctaVideo: "Produktvideo ansehen",
    navTour: "Video-Tour",
    navFeatures: "Funktionen",
    navTemplates: "Vorlagen",
    navLinked: "Verknüpft",
    login: "Anmelden",
    getStarted: "Loslegen",
    workspace: "Workspace",
    voiceOn: "Sprache an",
    voiceOff: "Sprache",
    ok: "OK",
    submit: "Absenden",
    pressEnter: "Enter drücken",
    answeredOf: "beantwortet",
  },
  ja: {
    welcomeTitle: "Formflow へようこそ",
    welcomeSub: "誰もが最後まで答えたくなるフォームを、世界中の言語で。",
    welcomeSkip: "はじめる",
    heroBadge: "会話型UI · 多言語対応 · 音声入力 & QR",
    heroTitleStart: "尋問ではなく、",
    heroTitleAccent: "会話",
    heroTitleEnd: "のようなフォーム体験を。",
    heroDesc:
      "滑らかなガラスアニメーション、ハンズフリー音声入力、QRコード共有、SlackやGoogleスプレッドシート連携を数分で構築。",
    ctaPrimary: "無料で作成する",
    ctaVideo: "デモ動画を見る",
    navTour: "動画ツアー",
    navFeatures: "機能",
    navTemplates: "テンプレート",
    navLinked: "連携アカウント",
    login: "ログイン",
    getStarted: "始める",
    workspace: "ワークスペース",
    voiceOn: "音声オン",
    voiceOff: "音声",
    ok: "OK",
    submit: "送信",
    pressEnter: "Enterキー",
    answeredOf: "回答済み",
  },
  ar: {
    welcomeTitle: "مرحباً بك في Formflow",
    welcomeSub: "نماذج يستمتع الناس بإكمالها — بكل اللغات.",
    welcomeSkip: "ابدأ الآن",
    heroBadge: "واجهة تفاعلية · متعدد اللغات · صوت و QR",
    heroTitleStart: "نماذج تشعر وكأنها ",
    heroTitleAccent: "محادثة",
    heroTitleEnd: " وليست استجواباً.",
    heroDesc:
      "اطرح سؤالاً واحداً في كل مرة مع انتقالات زجاجية سلسة، إدخال صوتي، مشاركة QR فورية، ومزامنة مباشرة مع Slack و Sheets.",
    ctaPrimary: "ابدأ مجاناً",
    ctaVideo: "شاهد الفيديو",
    navTour: "جولة فيديو",
    navFeatures: "المميزات",
    navTemplates: "القوالب",
    navLinked: "الحسابات المرتبطة",
    login: "تسجيل الدخول",
    getStarted: "ابدأ الآن",
    workspace: "مساحة العمل",
    voiceOn: "الصوت مفعل",
    voiceOff: "الصوت",
    ok: "موافق",
    submit: "إرسال",
    pressEnter: "اضغط Enter",
    answeredOf: "تمت الإجابة",
  },
};

interface I18nState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

export const useI18nStore = create<I18nState>()(
  persist(
    (set) => ({
      locale: "en",
      setLocale: (locale) => set({ locale }),
    }),
    { name: "formflow-locale-storage" },
  ),
);

export function useT() {
  const locale = useI18nStore((s) => s.locale);
  const meta = LOCALES.find((l) => l.code === locale) ?? LOCALES[0]!;
  return { t: DICTIONARIES[locale], locale, meta };
}
