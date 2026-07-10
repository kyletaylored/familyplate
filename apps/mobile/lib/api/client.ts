import * as SecureStore from "expo-secure-store";

export const SECURE_STORE_KEYS = {
  SERVER_URL: "SERVER_URL",
  // Single long-lived Bearer token from apps/cms's native
  // POST /api/users/login (Payload's own local auth strategy) — replaces
  // the old app's separate access/refresh token pair. The new backend
  // (Payload CMS) has no refresh-token endpoint; a 401 just means "log in
  // again," same as any expired-token API.
  TOKEN: "TOKEN",
} as const;

const TIMEOUT_MS = 5000;

export class ApiOfflineError extends Error {
  constructor(message = "Server unreachable") {
    super(message);
    this.name = "ApiOfflineError";
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Payload's REST API doesn't use one uniform envelope — the shape differs
// by operation: a list is `{docs, totalDocs, ...}`, a single document is
// the bare object, a create is `{doc, message}`, an error is
// `{errors:[{message}]}`. This normalizes all of them into one shape
// call sites can rely on, so the old app's `{data, error}` call-site
// pattern doesn't need to be re-learned from scratch at every screen.
export interface ApiList<T> {
  items: T[];
  total: number;
}

async function getServerUrl(): Promise<string> {
  const url = await SecureStore.getItemAsync(SECURE_STORE_KEYS.SERVER_URL);
  if (!url) throw new ApiOfflineError("No server configured");
  return url.replace(/\/$/, "");
}

function normalize<T>(json: unknown): T {
  if (json && typeof json === "object") {
    if ("errors" in json && Array.isArray((json as { errors: unknown }).errors)) {
      const errors = (json as { errors: { message?: string }[] }).errors;
      throw new ApiError(errors[0]?.message ?? "Request failed", 0);
    }
    if ("doc" in json) return (json as { doc: T }).doc;
    if ("docs" in json && "totalDocs" in json) {
      const list = json as { docs: T; totalDocs: number };
      return { items: list.docs, total: list.totalDocs } as unknown as T;
    }
  }
  return json as T;
}

async function request<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const serverUrl = await getServerUrl();
  const token = await SecureStore.getItemAsync(SECURE_STORE_KEYS.TOKEN);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${serverUrl}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const message =
        json && typeof json === "object" && "errors" in json
          ? ((json as { errors: { message?: string }[] }).errors[0]?.message ?? "Request failed")
          : "Request failed";
      throw new ApiError(message, res.status);
    }

    return normalize<T>(json);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof Error && e.name === "AbortError") {
      throw new ApiOfflineError("Request timed out");
    }
    throw new ApiOfflineError();
  } finally {
    clearTimeout(timeout);
  }
}

export const apiClient = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
};

// Used by the connect screen to verify a candidate server URL before it's
// been saved to secure storage (and thus before apiClient can be used).
export async function checkServerHealth(candidateUrl: string): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${candidateUrl.replace(/\/$/, "")}/api/health`, {
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export async function loginToServer(
  candidateUrl: string,
  username: string,
  password: string,
): Promise<{ success: true } | { success: false; error: "unreachable" | "invalid_credentials" }> {
  const baseUrl = candidateUrl.replace(/\/$/, "");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    // Payload's native login accepts either field per loginWithUsername's
    // allowEmailLogin config — sending both lets the same form field work
    // whether the household member typed their username or their email.
    const res = await fetch(`${baseUrl}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email: username, password }),
      signal: controller.signal,
    });
    if (res.status === 401) return { success: false, error: "invalid_credentials" };
    if (!res.ok) return { success: false, error: "unreachable" };

    // Payload's native login response is flat: {message, user, token, exp} —
    // not wrapped in a {data} envelope like the old app's endpoints.
    const json: { token?: string } = await res.json();
    if (!json.token) return { success: false, error: "invalid_credentials" };

    await SecureStore.setItemAsync(SECURE_STORE_KEYS.SERVER_URL, baseUrl);
    await SecureStore.setItemAsync(SECURE_STORE_KEYS.TOKEN, json.token);
    return { success: true };
  } catch {
    return { success: false, error: "unreachable" };
  } finally {
    clearTimeout(timeout);
  }
}
