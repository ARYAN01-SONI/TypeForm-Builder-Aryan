/**
 * The registry's creator-side parts (builder settings and editors, results summaries), split
 * from `registry.ts` so the respondent page only downloads Inputs and schemas.
 */
import { DropdownSettings } from "./dropdown/Settings";
import { FileUploadSettings } from "./file-upload/Settings";
import { LongTextSettings } from "./long-text/Settings";
import { MultipleChoiceSettings } from "./multiple-choice/Settings";
import { NumberSettings } from "./number/Settings";
import { NumberSummaryView } from "./number/Summary";
import { PaymentSettings } from "./payment/Settings";
import { RatingSettings } from "./rating/Settings";
import { RatingSummaryView } from "./rating/Summary";
import { ChoiceSummaryView } from "./shared/choice-summary";
import { OptionsEditor } from "./shared/options-editor";
import { TextSummaryView } from "./shared/text-summary";
import { ShortTextSettings } from "./short-text/Settings";
import type { CreatorParts, QuestionType } from "./types";
import { YesNoSummaryView } from "./yes-no/Summary";

// As in registry.ts: each entry has its own props/summary types.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCreatorParts = CreatorParts<any, any>;

const creatorParts = {
  short_text: { SettingsPanel: ShortTextSettings, SummaryView: TextSummaryView },
  long_text: { SettingsPanel: LongTextSettings, SummaryView: TextSummaryView },
  email: { SettingsPanel: null, SummaryView: TextSummaryView },
  number: { SettingsPanel: NumberSettings, SummaryView: NumberSummaryView },
  multiple_choice: {
    SettingsPanel: MultipleChoiceSettings,
    Editor: OptionsEditor,
    SummaryView: ChoiceSummaryView,
  },
  dropdown: {
    SettingsPanel: DropdownSettings,
    Editor: OptionsEditor,
    SummaryView: ChoiceSummaryView,
  },
  yes_no: { SettingsPanel: null, SummaryView: YesNoSummaryView },
  rating: { SettingsPanel: RatingSettings, SummaryView: RatingSummaryView },
  file_upload: { SettingsPanel: FileUploadSettings, SummaryView: TextSummaryView },
  payment: { SettingsPanel: PaymentSettings, SummaryView: TextSummaryView },
} satisfies Record<QuestionType, AnyCreatorParts>;

export function getCreatorParts(type: QuestionType): AnyCreatorParts {
  return creatorParts[type];
}
