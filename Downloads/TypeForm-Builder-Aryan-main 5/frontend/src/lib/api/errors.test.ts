import { describe, expect, it } from "vitest";
import { ApiError } from "./errors";

describe("ApiError.fromResponse", () => {
  it("parses the error envelope", async () => {
    const body = {
      error: {
        code: "validation_error",
        message: "Some answers are invalid.",
        details: [{ question_id: "q1", field: null, message: "Please fill this in." }],
      },
    };
    const error = await ApiError.fromResponse(Response.json(body, { status: 422 }));
    expect(error).toMatchObject({
      status: 422,
      code: "validation_error",
      details: body.error.details,
    });
    expect(error.message).toBe("Some answers are invalid.");
  });

  it("falls back when the body is not an envelope", async () => {
    const error = await ApiError.fromResponse(
      new Response("oops", { status: 502, statusText: "Bad Gateway" }),
    );
    expect(error).toMatchObject({ status: 502, code: "http_error", message: "Bad Gateway" });
  });
});
