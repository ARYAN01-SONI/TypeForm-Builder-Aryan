import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublicForm } from "@/features/respondent/api";
import { FormFlow } from "@/features/respondent/components/form-flow";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const form = await getPublicForm(slug);
  if (!form) notFound();
  const welcome = form.settings.welcome_screen as { description?: string } | undefined;
  const description =
    welcome?.description ?? `Fill in “${form.title}”. It only takes a few minutes.`;
  return {
    title: form.title,
    description,
    openGraph: { title: form.title, description, url: `/to/${slug}`, type: "website" },
    twitter: { card: "summary", title: form.title, description },
  };
}

export default function PublicFormPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-dvh bg-form-bg" />}>
      <PublicForm params={params} />
    </Suspense>
  );
}

async function PublicForm({ params }: Props) {
  const form = await getPublicForm((await params).slug);
  if (!form) notFound();
  return <FormFlow form={form} />;
}
