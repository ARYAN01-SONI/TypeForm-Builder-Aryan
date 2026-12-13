"use client";

import { motion } from "framer-motion";
import { QuestionScreen } from "@/components/common/question-screen";
import { DESCRIPTION_MAX, TITLE_MAX } from "@/lib/constants";
import { getCreatorParts } from "@/question-types/creator-registry";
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
  const { Input } = getQuestionType(question.type);
  const { Editor } = getCreatorParts(question.type);
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.985, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex min-h-full items-center px-6 py-12 @lg:px-12 @3xl:px-20"
    >
      <QuestionScreen
        number={number}
        title={
          <InlineText
            label="Question"
            placeholder="Your question here."
            value={question.title}
            maxLength={TITLE_MAX}
            onChange={(title) => onEdit({ title })}
            suffix={question.required ? " *" : undefined}
          />
        }
        description={
          <InlineText
            label="Description"
            placeholder="Description (optional)"
            value={question.description ?? ""}
            maxLength={DESCRIPTION_MAX}
            onChange={(description) => onEdit({ description: description || null })}
          />
        }
      >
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
      </QuestionScreen>
    </motion.div>
  );
}
