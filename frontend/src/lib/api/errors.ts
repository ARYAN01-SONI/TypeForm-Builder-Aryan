import type { ErrorDetail, ErrorResponse } from "@/types/api";

/** Any failed API call. Mirrors the backend's error envelope. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }

  static async fromResponse(res: Response): Promise<ApiError> {
    const body = (await res.json().catch(() => null)) as Partial<ErrorResponse> | null;
    const error = body?.error;
    return error
      ? new ApiError(res.status, error.code, error.message, error.details)
      : new ApiError(res.status, "http_error", res.statusText || "Request failed.");
  }
}
