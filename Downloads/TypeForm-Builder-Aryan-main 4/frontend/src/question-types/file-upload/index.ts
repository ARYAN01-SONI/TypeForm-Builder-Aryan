import { Upload } from "lucide-react";
import type { QuestionTypeDefinition } from "../types";
import { FileUploadInput } from "./Input";
import { schema, type FileUploadProperties } from "./schema";

export const fileUpload: QuestionTypeDefinition<string, FileUploadProperties> = {
  type: "file_upload",
  label: "File Upload",
  icon: Upload,
  color: "#e2e0f8",
  defaultProperties: { max_size_mb: 10, allowed_types: "pdf,png,jpg,docx" },
  Input: FileUploadInput,
  schema,
  formatAnswer: (value) => value,
};
