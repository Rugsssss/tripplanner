// Central HTTP layer for the app.
//
// The backend authenticates with a session cookie and protects mutating
// requests with CSRF tokens (see AuthController#csrf). Every call therefore
// goes through this wrapper so that:
//   - the session cookie is always sent (`credentials: "include"`),
//   - a CSRF token is attached to POST/PUT/PATCH/DELETE automatically,
//   - non-2xx responses are turned into a typed `ApiError`.
//
// Feature code should import `api` (or the `apiGet`/`apiPost`/... helpers)
// rather than calling `fetch` directly, so new endpoints inherit this
// behaviour for free.

export const API_URL: string =
  import.meta.env.VITE_API_URL || "http://localhost:8080";

interface CsrfToken {
  token: string;
  headerName: string;
  parameterName: string;
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

let csrfCache: CsrfToken | null = null;

async function fetchCsrfToken(): Promise<CsrfToken | null> {
  if (csrfCache) return csrfCache;

  try {
    const response = await fetch(`${API_URL}/api/auth/csrf`, {
      credentials: "include",
    });
    if (!response.ok) return null;
    csrfCache = (await response.json()) as CsrfToken;
    return csrfCache;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  /** True when the failure is because the user is not signed in. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  /** Plain object (JSON-encoded automatically) or a pre-built body. */
  body?: unknown;
  /** Query params appended to the path, skipping null/undefined values. */
  query?: Record<string, string | number | boolean | null | undefined>;
}

function buildUrl(path: string, query?: ApiRequestOptions["query"]): string {
  const url = new URL(
    path.startsWith("http") ? path : `${API_URL}${path}`
  );
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== null && value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    let message: string | null = null;

    if (payload && typeof payload === "object") {
      const body = payload as Record<string, unknown>;

      if (typeof body.message === "string") {
        message = body.message;
      } else {
        const firstMessage = Object.values(body).find(
          (value) => typeof value === "string"
        );

        if (typeof firstMessage === "string") {
          message = firstMessage;
        }
      }
    }

    throw new ApiError(
      response.status,
      message || `Request failed with status ${response.status}`,
      payload
    );
  }

  return payload as T;
}

export async function api<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);

  const hasJsonBody =
    options.body !== undefined &&
    !(options.body instanceof FormData) &&
    !(typeof options.body === "string");

  if (hasJsonBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (MUTATING_METHODS.has(method)) {
    const csrf = await fetchCsrfToken();
    if (csrf && !headers.has(csrf.headerName)) {
      headers.set(csrf.headerName, csrf.token);
    }
  }

  const requestInit: RequestInit = {
    ...options,
    method,
    headers,
    credentials: "include",
    body: hasJsonBody
      ? JSON.stringify(options.body)
      : (options.body as BodyInit | undefined),
  };

  const url = buildUrl(path, options.query);
  let response = await fetch(url, requestInit);

  // A stale CSRF token surfaces as 403 — refresh once and retry.
  if (response.status === 403 && MUTATING_METHODS.has(method)) {
    csrfCache = null;
    const csrf = await fetchCsrfToken();
    if (csrf) {
      headers.set(csrf.headerName, csrf.token);
      response = await fetch(url, { ...requestInit, headers });
    }
  }

  return parseResponse<T>(response);
}

export const apiGet = <T>(path: string, options: ApiRequestOptions = {}) =>
  api<T>(path, { ...options, method: "GET" });

export const apiPost = <T>(
  path: string,
  body?: unknown,
  options: ApiRequestOptions = {}
) => api<T>(path, { ...options, method: "POST", body });

export const apiPut = <T>(
  path: string,
  body?: unknown,
  options: ApiRequestOptions = {}
) => api<T>(path, { ...options, method: "PUT", body });

export const apiDelete = <T>(path: string, options: ApiRequestOptions = {}) =>
  api<T>(path, { ...options, method: "DELETE" });
