"use client";

import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Check, Lock, Mail, Sparkles, User } from "lucide-react";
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

const ROLES = [
  "Product & Design",
  "Engineering",
  "Marketing & Growth",
  "HR & Recruiting",
  "Founder",
];

export default function SignupPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const signup = useAuthStore((s) => s.signup);
  const loginWithProvider = useAuthStore((s) => s.loginWithProvider);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(ROLES[0]!);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Please fill in your name and email.");
      return;
    }
    signup(name, email, role);
    toast.success("Account created! Welcome to Formflow.");
    queryClient.clear();
    router.push("/workspace");
  };

  const handleOAuth = (provider: "google" | "github" | "microsoft") => {
    setLoadingProvider(provider);
    setTimeout(() => {
      loginWithProvider(provider);
      toast.success(`Signed up with ${provider[0]!.toUpperCase()}${provider.slice(1)}`);
      queryClient.clear();
      router.push("/workspace");
    }, 450);
  };

  return (
    <div className="grid min-h-dvh bg-[#17101B] text-white lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-[radial-gradient(ellipse_90%_60%_at_20%_10%,rgba(168,85,247,0.22),transparent_65%),linear-gradient(180deg,#372738_0%,#251A28_58%,#17101B_100%)] p-10 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-fuchsia-600/20 blur-3xl"
        />
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/">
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
          transition={{ duration: 0.55 }}
          className="relative z-10 max-w-md space-y-6"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-medium text-violet-200">
            <Sparkles className="size-3.5 text-violet-300" /> Free forever plan included
          </span>
          <h1
            style={{ fontFamily: lora.style.fontFamily }}
            className="text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
          >
            Launch conversational forms in under two minutes.
          </h1>
          <ul className="space-y-3 text-sm text-white/80">
            {[
              "Unlimited forms, branching logic & custom themes",
              "Logic jumps, custom themes & CSV export, all free",
              "Payment collection & drag-and-drop file uploads",
              "Instant CSV export & question-level drop-off analytics",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-violet-500/25 text-violet-200">
                  <Check className="size-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </motion.div>

        <p className="relative z-10 text-xs text-white/50">
          No credit card required · Cancel or export anytime
        </p>
      </div>

      <div className="flex flex-col justify-center bg-[#17101B] px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm rounded-2xl border border-white/12 bg-[#221826]/80 p-6 shadow-[0_24px_60px_-15px_rgba(168,85,247,0.25)] backdrop-blur-xl sm:p-7">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/">
              <Logo inverted className="text-white" />
            </Link>
            <Link href="/login" className="text-sm font-medium text-violet-300 hover:underline">
              Log in
            </Link>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-white">Create your account</h2>
          <p className="mt-1.5 text-sm text-white/65">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-violet-300 hover:underline">
              Log in
            </Link>
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2">
            {(["google", "github", "microsoft"] as const).map((provider) => (
              <Button
                key={provider}
                type="button"
                variant="secondary"
                className="h-10 border-white/15 bg-white/8 text-white capitalize hover:bg-white/14"
                disabled={loadingProvider !== null}
                onClick={() => handleOAuth(provider)}
              >
                {loadingProvider === provider ? "…" : provider}
              </Button>
            ))}
          </div>

          <div className="my-6 flex items-center gap-3 text-[11px] text-white/45">
            <span className="h-px flex-1 bg-white/12" />
            OR SIGN UP WITH EMAIL
            <span className="h-px flex-1 bg-white/12" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/85">Full name</label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/45" />
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aryan Mehta"
                  className="h-10 border-white/15 bg-black/25 pl-9 text-white placeholder:text-white/40"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/85">Work email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/45" />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aryan@company.com"
                  className="h-10 border-white/15 bg-black/25 pl-9 text-white placeholder:text-white/40"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/85">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/45" />
                <Input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="h-10 border-white/15 bg-black/25 pl-9 text-white placeholder:text-white/40"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/85">
                Primary use case
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      role === r
                        ? "bg-white text-[#191919]"
                        : "border border-white/15 bg-white/5 text-white/75 hover:bg-white/10"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              className="h-10 w-full gap-2 rounded-xl bg-white font-semibold text-[#191919] hover:bg-white/90"
            >
              Create free account <ArrowRight className="size-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
