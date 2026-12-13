/**
 * A small fetch client typed from the generated OpenAPI `paths`.
 *
 *   api.get("/forms/{form_id}", { path: { form_id } })   // → FormDetail
 *   api.post("/forms/{form_id}/questions", { path: { form_id }, body: { type: "rating" } })
 *   api.url("/forms/{form_id}/responses/export.csv", { path: { form_id } })  // for links
 */
import { DEFAULT_USER, useAuthStore } from "@/lib/auth/auth-store";
import type { paths } from "@/types/api.generated";
import { ApiError } from "./errors";

const ENV_API_URL = process.env.NEXT_PUBLIC_API_URL;
/** The configured API, except that a local default follows the page's LAN host (phone testing). */
function getApiBaseUrl() {
  if (ENV_API_URL && !/\/\/(localhost|127\.0\.0\.1)[:/]/.test(ENV_API_URL)) return ENV_API_URL;
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return `${window.location.protocol}//${host}:8000/api/v1`;
    }
  }
  return ENV_API_URL ?? "http://localhost:8000/api/v1";
}

type Prefix = "/api/v1";
type Method = "get" | "post" | "put" | "patch" | "delete";
type ApiPath = keyof paths extends infer K ? (K extends `${Prefix}${infer P}` ? P : never) : never;
type Operation<P extends ApiPath, M extends Method> = paths[`${Prefix}${P}`][M];
type PathsWith<M extends Method> = {
  [P in ApiPath]: Operation<P, M> extends { responses: unknown } ? P : never;
}[ApiPath];

type Json<T> = T extends { content: { "application/json": infer B } } ? B : never;
type Success<O> = O extends { responses: infer R }
  ? 200 extends keyof R
    ? Json<R[200]>
    : 201 extends keyof R
      ? Json<R[201]>
      : void
  : never;
type Params<O> = O extends { parameters: infer Prm }
  ? {
      [
        K in "path" | "query" as K extends keyof Prm
          ? Prm[K] extends undefined
            ? never
            : K
          : never
      ]: K extends keyof Prm ? Prm[K] : never;
    }
  : object;
type Body<O> = O extends { requestBody: { content: { "application/json": infer B } } }
  ? { body: B }
  : O extends { requestBody?: { content: { "application/json": infer B } } }
    ? { body?: B }
    : object;
type Options<O> = Params<O> & Body<O> & { signal?: AbortSignal; keepalive?: boolean };

interface RawOptions {
  path?: Record<string, string>;
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  signal?: AbortSignal;
  /** Lets the request outlive the page (saving while the tab closes). */
  keepalive?: boolean;
}

function buildUrl(template: string, options: RawOptions = {}) {
  const path = template.replace(/\{(\w+)\}/g, (_, key: string) =>
    encodeURIComponent(options.path?.[key] ?? ""),
  );
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined) query.set(key, String(value));
  }
  return `${getApiBaseUrl()}${path}${query.size ? `?${query}` : ""}`;
}

function getAuthHeaders(hasBody: boolean): Record<string, string> {
  const headers: Record<string, string> = {};
  if (hasBody) headers["Content-Type"] = "application/json";
  if (typeof window !== "undefined") {
    const user = useAuthStore.getState().user;
    // The built-in demo profile maps to the backend's default (seeded) creator.
    if (user?.email && user.email !== DEFAULT_USER.email) headers["X-User-Email"] = user.email;
    if (user?.name) headers["X-User-Name"] = user.name;
  }
  return headers;
}

async function request(method: Method, template: string, options: RawOptions = {}) {
  const url = buildUrl(template, options);
  const hasBody = options.body !== undefined;
  let res: Response;
  try {
    res = await fetch(url, {
      method: method.toUpperCase(),
      headers: getAuthHeaders(hasBody),
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
      keepalive: options.keepalive,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiError(0, "network_error", "Can't reach the server. Check your connection.");
  }
  if (!res.ok) throw await ApiError.fromResponse(res);
  return res.status === 204 ? undefined : res.json();
}

function method<M extends Method>(m: M) {
  return <P extends PathsWith<M>>(
    path: P,
    ...[options]: object extends Options<Operation<P, M>>
      ? [Options<Operation<P, M>>?]
      : [Options<Operation<P, M>>]
  ): Promise<Success<Operation<P, M>>> => request(m, path, options as RawOptions);
}

export const api = {
  get: method("get"),
  post: method("post"),
  put: method("put"),
  patch: method("patch"),
  delete: method("delete"),
  /** The full URL of a GET endpoint, for downloads the browser handles itself. */
  url: <P extends PathsWith<"get">>(path: P, options: Params<Operation<P, "get">>) =>
    buildUrl(path, options as RawOptions),
};
