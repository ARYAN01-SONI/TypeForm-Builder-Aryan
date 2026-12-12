"use client";

import { ArrowRight } from "lucide-react";
import { getQuestionType } from "@/question-types/registry";
import type { QuestionOut } from "@/types/api";
import type { QuestionEdit } from "../questions";
import { InlineText } from "./inline-text";

const noop = () => {};

/** Live preview of the selected question on the respondent theme, edited in place. */
export function Canvas({
  question,
  number,
  onEdit,
}: {
  question: QuestionOut;
  number: number;
  onEdit: (edit: QuestionEdit | ((question: QuestionOut) => QuestionEdit)) => void;
}) {
  const { Input, Editor } = getQuestionType(question.type);
  return (
    <div className="flex min-h-full items-center px-6 py-12 @lg:px-12 @3xl:px-20">
      <div className="mx-auto flex w-full max-w-2xl gap-3 text-question">
        <span className="mt-1.5 flex h-6 shrink-0 items-center gap-1 text-base text-answer">
          {number}
          <ArrowRight className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <InlineText
            label="Question"
            placeholder="Your question here."
            value={question.title}
            maxLength={1000}
            onChange={(title) => onEdit({ title })}
            suffix={question.required ? " *" : undefined}
            className="text-2xl leading-snug"
          />
          <InlineText
            label="Description"
            placeholder="Description (optional)"
            value={question.description ?? ""}
            maxLength={2000}
            onChange={(description) => onEdit({ description: description || null })}
            className="mt-2 text-lg text-question/70"
          />
          <div className="mt-8">
            {Editor ? (
              <Editor
                question={question}
                onOptionsChange={(update) => onEdit((q) => ({ options: update(q.options) }))}
              />
            ) : (
              <Input
                question={question}
                value={undefined}
                onChange={noop}
                onSubmit={noop}
                mode="preview"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
