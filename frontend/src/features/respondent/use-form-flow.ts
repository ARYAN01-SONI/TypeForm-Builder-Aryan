import { useEffect, useEffectEvent, useReducer, useState } from "react";
import { ApiError } from "@/lib/api/errors";
import { toast } from "sonner";
import { showError } from "@/lib/notify";
import type { PublicForm } from "@/types/api";
import { submitResponse } from "./api";
import { flowReducer, initFlow, pathOf, toAnswers } from "./flow";

/** Long enough to see the picked choice blink, as Typeform does. */
const AUTO_ADVANCE_MS = 300;

export function useFormFlow(form: PublicForm, welcome: boolean, previewOnly = false) {
  const [state, dispatch] = useReducer(flowReducer, form, (f) =>
    initFlow(f.questions, f.logic, welcome),
  );
  const [startedAt, setStartedAt] = useState("");

  useEffect(() => {
    setStartedAt(new Date().toISOString());
  }, []);

  useEffect(() => {
    if (!state.autoAdvance) return;
    const timer = setTimeout(() => dispatch({ type: "next" }), AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [state.autoAdvance, state.answers]);

  const submit = useEffectEvent(async () => {
    if (previewOnly) {
      dispatch({ type: "submitted" });
      toast.info("Preview completed! Publish the form to save live responses.");
      return;
    }
    try {
      await submitResponse(form.slug, toAnswers(state), startedAt || new Date().toISOString());
      dispatch({ type: "submitted" });
    } catch (error) {
      const invalid = error instanceof ApiError && error.status === 422 ? error.details : [];
      dispatch({ type: "failed", details: invalid });
      const onPath = new Set(pathOf(state).map((i) => state.questions[i]!.id));
      if (invalid.some((d) => d.question_id && onPath.has(d.question_id))) return;
      // A 422 the flow can't point at means the form (or its logic) changed since it loaded.
      if (invalid.length) toast.error("This form has changed. Please reload the page.");
      else showError(error);
    }
  });

  useEffect(() => {
    if (state.status === "submitting") void submit();
  }, [state.status]);

  return { state, dispatch };
}
