"use client";

import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Check, Lock, Mail, Sparkles, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/auth/auth-store";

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
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0445AF] p-10 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/15 blur-3xl"
        />
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/">
            <Logo className="text-white [&_span]:text-white" />
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/20 px-3.5 py-1.5 text-xs text-white/90 transition hover:bg-white/10"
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
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <Sparkles className="size-3.5" /> Free forever plan included
          </span>
          <h1 className="text-4xl leading-tight font-semibold tracking-tight">
            Launch conversational forms in under two minutes.
          </h1>
          <ul className="space-y-3 text-sm text-white/85">
            {[
              "Unlimited forms, branching logic & custom themes",
              "Logic jumps, custom themes & CSV export, all free",
              "Payment collection & drag-and-drop file uploads",
              "Instant CSV export & question-level drop-off analytics",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/20">
                  <Check className="size-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </motion.div>

        <p className="relative z-10 text-xs text-white/60">
          No credit card required · Cancel or export anytime
        </p>
      </div>

      <div className="flex flex-col justify-center bg-panel px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/">
              <Logo />
            </Link>
            <Link href="/login" className="text-sm font-medium text-answer hover:underline">
              Log in
            </Link>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-ink">Create your account</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-answer hover:underline">
              Log in
            </Link>
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2">
            {(["google", "github", "microsoft"] as const).map((provider) => (
              <Button
                key={provider}
                type="button"
                variant="secondary"
                className="h-10 capitalize"
                disabled={loadingProvider !== null}
                onClick={() => handleOAuth(provider)}
              >
                {loadingProvider === provider ? "…" : provider}
              </Button>
            ))}
          </div>

          <div className="my-6 flex items-center gap-3 text-xs text-ink-subtle">
            <span className="h-px flex-1 bg-line" />
            OR SIGN UP WITH EMAIL
            <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Full name</label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aryan Mehta"
                  className="h-10 pl-9"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Work email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aryan@company.com"
                  className="h-10 pl-9"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
                <Input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="h-10 pl-9"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Primary use case</label>
              <div className="flex flex-wrap gap-1.5">
                {ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      role === r
                        ? "bg-ink text-white"
                        : "border border-line bg-canvas text-ink-muted hover:text-ink"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" className="h-10 w-full gap-2">
              Create free account <ArrowRight className="size-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
