import Link from "next/link";
import { LogoMark } from "@/components/common/logo";
import { APP_NAME } from "@/lib/constants";

/** Respondent flow placeholder: the one-question-at-a-time flow replaces this. */
export default function PublicFormPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-form-bg px-6 text-center text-question">
      <p className="text-2xl font-medium sm:text-3xl">This form will open here.</p>
      <p className="mt-3 text-question/60">One question at a time, with keyboard shortcuts.</p>
      <Link
        href="/"
        className="fixed right-4 bottom-4 inline-flex items-center gap-1.5 rounded-md bg-panel px-2.5 py-1.5 text-xs font-medium text-ink shadow ring-1 ring-line"
      >
        <LogoMark className="size-4" /> Made with {APP_NAME}
      </Link>
    </main>
  );
}
