import { answer, text } from "../shared/validation";
import type { Question } from "../types";

export interface FileUploadProperties {
  max_size_mb: number;
  allowed_types: string;
}

export const schema = (q: Question<FileUploadProperties>) => answer(q.required, text(10000));
