"use client";

import { Flag } from "lucide-react";
import { useId, useState } from "react";
import {
  ENDING_DEFAULTS,
  EndingScreen,
  endingButtonClass,
} from "@/components/common/ending-screen";
import { Input } from "@/components/ui/input";
import { APP_NAME, BUTTON_TEXT_MAX, DESCRIPTION_MAX, TITLE_MAX, URL_MAX } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ThankYouScreenText } from "@/types/api";
import { InlineText } from "./inline-text";
import { Section } from "./settings-panel";

type Edit = (change: ThankYouScreenText) => void;

/** The thank-you screen on the canvas, its texts edited in place. Empty texts show the defaults. */
export function ThankYouCanvas({
  screen,
  onEdit,
}: {
  screen?: ThankYouScreenText | null;
  onEdit: Edit;
}) {
  return (
    <div className="flex min-h-full items-center px-6 py-12 @lg:px-12 @3xl:px-20">
      <EndingScreen
        title={
          <InlineText
            label="Thank-you title"
            placeholder={ENDING_DEFAULTS.title}
            value={screen?.title ?? ""}
            maxLength={TITLE_MAX}
            onChange={(title) => onEdit({ title: title || null })}
          />
        }
        description={
          <InlineText
            label="Thank-you description"
            placeholder="Description (optional)"
            value={screen?.description ?? ""}
            maxLength={DESCRIPTION_MAX}
            onChange={(description) => onEdit({ description: description || null })}
          />
        }
        button={
          <div className={endingButtonClass}>
            <InlineText
              label="Button text"
              placeholder={ENDING_DEFAULTS.buttonText}
              value={screen?.button_text ?? ""}
              maxLength={BUTTON_TEXT_MAX}
              onChange={(text) => onEdit({ button_text: text || null })}
            />
          </div>
        }
      />
    </div>
  );
}

const isUrl = (text: string) => /^https?:\/\/\S+$/i.test(text);

/** Right panel for the thank-you screen: where its button leads. */
export function ThankYouSettings({
  screen,
  onEdit,
}: {
  screen?: ThankYouScreenText | null;
  onEdit: Edit;
}) {
  const id = useId();
  const hintId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && draft !== "" && !isUrl(draft);
  return (
    <aside className="w-72 shrink-0 overflow-y-auto rounded-lg border border-line bg-panel">
      <Section title="Ending">
        <div className="flex items-center gap-2.5 rounded-md border border-line px-2.5 py-2 text-sm">
          <span className="grid size-6 place-items-center rounded bg-canvas">
            <Flag className="size-3.5" aria-hidden />
          </span>
          Thank you screen
        </div>
      </Section>
      <Section title="Button">
        <label htmlFor={id} className="text-sm">
          Button link
        </label>
        <Input
          id={id}
          type="url"
          inputMode="url"
          placeholder="https://"
          maxLength={URL_MAX}
          aria-invalid={invalid}
          aria-describedby={hintId}
          value={draft ?? screen?.button_url ?? ""}
          onChange={(e) => {
            const url = e.target.value.trim();
            setDraft(url);
            if (url === "" || isUrl(url)) onEdit({ button_url: url || null });
          }}
          onBlur={() => setDraft(null)}
          className={cn("mt-1.5 h-9", invalid && "border-danger focus:border-danger")}
        />
        <p id={hintId} className={cn("mt-1.5 text-xs", invalid ? "text-danger" : "text-ink-muted")}>
          {invalid
            ? "Enter a link starting with http:// or https://"
            : `Where the button takes people. Leave it empty to link to ${APP_NAME}.`}
        </p>
      </Section>
    </aside>
  );
}
