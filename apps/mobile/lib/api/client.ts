import * as SecureStore from "expo-secure-store";

export const SECURE_STORE_KEYS = {
  SERVER_URL: "SERVER_URL",
  ACCESS_TOKEN: "ACCESS_TOKEN",
  REFRESH_TOKEN: "REFRESH_TOKEN",
} as const;

const TIMEOUT_MS = 5000;

export class ApiOfflineError extends Error {
  constructor(message = "Server unreachable") {
    super(message);
    this.name = "ApiOfflineError";
  }
}

export interface ApiEnvelope<T> {
  data: T | null;
  error: { code: string; message: string } | null;
}

// Matches apps/server's paginated() response shape (lib/api/response.ts).
export interface ApiList<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

async function getServerUrl(): Promise<string> {
  const url = await SecureStore.getItemAsync(SECURE_STORE_KEYS.SERVER_URL);
  if (!url) throw new ApiOfflineError("No server configured");
  return url.replace(/\/$/, "");
}

async function refreshTokens(): Promise<boolean> {
  try {
    const serverUrl = await getServerUrl();
    const refreshToken = await SecureStore.getItemAsync(SECURE_STORE_KEYS.REFRESH_TOKEN);
    if (!refreshToken) return false;

    const res = await fetch(`${serverUrl}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;

    const json: ApiEnvelope<{ accessToken: string; refreshToken: string }> = await res.json();
    if (!json.data) return false;

    await SecureStore.setItemAsync(SECURE_STORE_KEYS.ACCESS_TOKEN, json.data.accessToken);
    await SecureStore.setItemAsync(SECURE_STORE_KEYS.REFRESH_TOKEN, json.data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

async function request<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  isRetry = false,
): Promise<ApiEnvelope<T>> {
  const serverUrl = await getServerUrl();
  const accessToken = await SecureStore.getItemAsync(SECURE_STORE_KEYS.ACCESS_TOKEN);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${serverUrl}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (res.status === 401 && !isRetry) {
      const refreshed = await refreshTokens();
      if (refreshed) return request<T>(method, path, body, true);
    }

    return (await res.json()) as ApiEnvelope<T>;
  } catch (e) {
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
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
      signal: controller.signal,
    });
    if (res.status === 401) return { success: false, error: "invalid_credentials" };
    if (!res.ok) return { success: false, error: "unreachable" };

    const json: ApiEnvelope<{ accessToken: string; refreshToken: string }> = await res.json();
    if (!json.data) return { success: false, error: "invalid_credentials" };

    await SecureStore.setItemAsync(SECURE_STORE_KEYS.SERVER_URL, baseUrl);
    await SecureStore.setItemAsync(SECURE_STORE_KEYS.ACCESS_TOKEN, json.data.accessToken);
    await SecureStore.setItemAsync(SECURE_STORE_KEYS.REFRESH_TOKEN, json.data.refreshToken);
    return { success: true };
  } catch {
    return { success: false, error: "unreachable" };
  } finally {
    clearTimeout(timeout);
  }
}
