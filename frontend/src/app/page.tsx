import type { Metadata } from "next";
import { AboutSection } from "@/features/landing/components/about-section";
import { BentoShowcase } from "@/features/landing/components/bento-showcase";
import { BrandMarquee } from "@/features/landing/components/brand-marquee";
import { CtaFooter } from "@/features/landing/components/cta-footer";
import { HeroSection } from "@/features/landing/components/hero";
import { LandingShell } from "@/features/landing/components/landing-shell";
import { LandingThemeProvider } from "@/features/landing/components/landing-theme";
import { LandingNavbar } from "@/features/landing/components/navbar";
import { StatsAndFaq } from "@/features/landing/components/stats-and-faq";
import { TemplatesSection } from "@/features/landing/components/templates-section";
import { VideoShowcase } from "@/features/landing/components/video-showcase";
import { WelcomeAndScrollChrome } from "@/features/landing/components/welcome-banner";

export const metadata: Metadata = {
  title: "Formflow — Conversational Forms & Workflow Builder",
  description:
    "Build conversational forms with Typeform-grade light & dark aurora UI, cursor physics, 7+ languages, voice input, QR sharing, branching logic, custom themes, and CSV export.",
};

export default function LandingPage() {
  return (
    <LandingThemeProvider>
      <LandingShell>
        <WelcomeAndScrollChrome />
        <LandingNavbar />
        <main className="relative z-10">
          <HeroSection />
          <BrandMarquee />
          <VideoShowcase />
          <BentoShowcase />
          <TemplatesSection />
          <StatsAndFaq />
          <AboutSection />
        </main>
        <CtaFooter />
      </LandingShell>
    </LandingThemeProvider>
  );
}
