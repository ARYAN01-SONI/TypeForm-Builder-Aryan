import { QuestionScreen } from "@/components/common/question-screen";
import { getQuestionType } from "@/question-types/registry";
import { SubmitContext } from "@/question-types/shared/submit-row";
import type { InputProps } from "@/question-types/types";
import type { QuestionOut } from "@/types/api";

export function QuestionStep({
  question,
  number,
  titleId,
  live,
  submitLabel,
  pending,
  ...input
}: Pick<InputProps<unknown, unknown>, "value" | "error" | "onChange" | "onSubmit"> & {
  question: QuestionOut;
  number: number;
  titleId: string;
  live: boolean;
  submitLabel: string;
  pending: boolean;
}) {
  const { Input } = getQuestionType(question.type);
  return (
    <SubmitContext value={{ label: submitLabel, pending }}>
      <QuestionScreen
        number={number}
        title={
          <h1 id={titleId}>
            {question.title}
            {question.required && " *"}
          </h1>
        }
        description={question.description}
      >
        <Input question={question} mode={live ? "live" : "preview"} {...input} />
      </QuestionScreen>
    </SubmitContext>
  );
}
