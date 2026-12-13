"use client";

import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Lock, Mail, Sparkles } from "lucide-react";
import { Lora } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/auth/auth-store";

const lora = Lora({ subsets: ["latin"], weight: ["400", "500"], preload: false });

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const login = useAuthStore((s) => s.login);
  const loginWithProvider = useAuthStore((s) => s.loginWithProvider);
  const [email, setEmail] = useState("aryan@formflow.dev");
  const [password, setPassword] = useState("••••••••••••");
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter your email address.");
      return;
    }
    login(email);
    toast.success("Welcome back!");
    queryClient.clear();
    router.push("/workspace");
  };

  const handleOAuth = (provider: "google" | "github" | "microsoft") => {
    setLoadingProvider(provider);
    setTimeout(() => {
      loginWithProvider(provider);
      toast.success(`Signed in with ${provider[0]!.toUpperCase()}${provider.slice(1)}`);
      queryClient.clear();
      router.push("/workspace");
    }, 450);
  };

  return (
    <div className="grid min-h-dvh bg-[#17101B] text-white lg:grid-cols-[1.05fr_1fr]">
      {/* Left Brand Showcase */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-[radial-gradient(ellipse_90%_60%_at_20%_10%,rgba(168,85,247,0.22),transparent_65%),linear-gradient(180deg,#372738_0%,#251A28_58%,#17101B_100%)] p-10 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-fuchsia-600/20 blur-3xl"
        />
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="text-white">
            <Logo inverted className="text-white" />
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-white/85 transition hover:bg-white/12"
          >
            Back to home
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-md space-y-6"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-medium text-violet-200">
            <Sparkles className="size-3.5 text-violet-300" /> AI Forms &amp; Workflows
          </span>
          <h1
            style={{ fontFamily: lora.style.fontFamily }}
            className="text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
          >
            Build forms people actually finish.
          </h1>
          <p className="text-base leading-relaxed text-white/70">
            Design one-question-at-a-time flows, connect logic jumps, and track live completion
            analytics in one workspace.
          </p>

          <div className="rounded-2xl border border-white/12 bg-[#2A1F2E]/75 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-white/60">
              <span>Live workspace metrics</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="size-3.5" /> Synced
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div>
                <p className="text-2xl font-bold">3.2x</p>
                <p className="text-xs text-white/60">Completion rate</p>
              </div>
              <div>
                <p className="text-2xl font-bold">10+</p>
                <p className="text-xs text-white/60">Question types</p>
              </div>
              <div>
                <p className="text-2xl font-bold">&lt; 2m</p>
                <p className="text-xs text-white/60">To publish</p>
              </div>
            </div>
          </div>
        </motion.div>

        <p className="relative z-10 text-xs text-white/50">
          © 2026 Formflow · Crafted for high-converting conversations
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-col justify-center bg-[#17101B] px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm rounded-2xl border border-white/12 bg-[#221826]/80 p-6 shadow-[0_24px_60px_-15px_rgba(168,85,247,0.25)] backdrop-blur-xl sm:p-7">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/">
              <Logo inverted className="text-white" />
            </Link>
            <Link href="/signup" className="text-sm font-medium text-violet-300 hover:underline">
              Sign up
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Log in to your workspace
            </h2>
            <p className="mt-1.5 text-sm text-white/65">
              Don&apos;t have an account?{" "}
              <Link href="/signup" className="font-medium text-violet-300 hover:underline">
                Create one free
              </Link>
            </p>

            {/* OAuth Linked Providers */}
            <div className="mt-6 space-y-2.5">
              <Button
                type="button"
                variant="secondary"
                className="h-10 w-full justify-center gap-2.5 border-white/15 bg-white/8 font-medium text-white hover:bg-white/14"
                disabled={loadingProvider !== null}
                onClick={() => handleOAuth("google")}
              >
                <GoogleIcon />
                {loadingProvider === "google" ? "Connecting Google…" : "Continue with Google"}
              </Button>
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-10 justify-center gap-2 border-white/15 bg-white/8 font-medium text-white hover:bg-white/14"
                  disabled={loadingProvider !== null}
                  onClick={() => handleOAuth("github")}
                >
                  <GitHubIcon />
                  {loadingProvider === "github" ? "Connecting…" : "GitHub"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="h-10 justify-center gap-2 border-white/15 bg-white/8 font-medium text-white hover:bg-white/14"
                  disabled={loadingProvider !== null}
                  onClick={() => handleOAuth("microsoft")}
                >
                  <MicrosoftIcon />
                  {loadingProvider === "microsoft" ? "Connecting…" : "Microsoft"}
                </Button>
              </div>
            </div>

            <div className="my-6 flex items-center gap-3 text-[11px] text-white/45">
              <span className="h-px flex-1 bg-white/12" />
              OR CONTINUE WITH EMAIL
              <span className="h-px flex-1 bg-white/12" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/85">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/45" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="h-10 border-white/15 bg-black/25 pl-9 text-white placeholder:text-white/40"
                  />
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-white/85">Password</label>
                  <Link href="/account" className="text-xs text-violet-300 hover:underline">
                    Manage linked accounts
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/45" />
                  <Input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-10 border-white/15 bg-black/25 pl-9 text-white placeholder:text-white/40"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="h-10 w-full gap-2 rounded-xl bg-white font-semibold text-[#191919] hover:bg-white/90"
              >
                Log in to Formflow <ArrowRight className="size-4" />
              </Button>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.02c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.04 11.04 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}
