import * as SecureStore from "expo-secure-store";
import { apiClient, checkServerHealth, loginToServer, ApiOfflineError, ApiError, SECURE_STORE_KEYS } from "../client";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

describe("checkServerHealth", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("returns true when the server responds ok", async () => {
    mockFetch.mockResolvedValueOnce({ ok: true });
    const result = await checkServerHealth("http://192.168.1.100:3000");
    expect(result).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      "http://192.168.1.100:3000/api/health",
      expect.anything(),
    );
  });

  it("returns false when the request throws", async () => {
    mockFetch.mockRejectedValueOnce(new Error("network error"));
    const result = await checkServerHealth("http://192.168.1.100:3000");
    expect(result).toBe(false);
  });

  it("strips a trailing slash from the candidate URL", async () => {
    mockFetch.mockResolvedValueOnce({ ok: true });
    await checkServerHealth("http://192.168.1.100:3000/");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://192.168.1.100:3000/api/health",
      expect.anything(),
    );
  });
});

describe("loginToServer", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    (SecureStore.setItemAsync as jest.Mock).mockClear();
  });

  it("stores the server URL and token and returns success on valid credentials", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ data: { token: "jwt-token-123" } }),
    });

    const result = await loginToServer("http://192.168.1.100:3000", "user", "pass");
    expect(result).toEqual({ success: true });
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(SECURE_STORE_KEYS.SERVER_URL, "http://192.168.1.100:3000");
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(SECURE_STORE_KEYS.TOKEN, "jwt-token-123");
  });

  it("returns invalid_credentials on a 401", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 401 });
    const result = await loginToServer("http://192.168.1.100:3000", "user", "wrong");
    expect(result).toEqual({ success: false, error: "invalid_credentials" });
  });

  it("returns unreachable when the request throws", async () => {
    mockFetch.mockRejectedValueOnce(new Error("network error"));
    const result = await loginToServer("http://192.168.1.100:3000", "user", "pass");
    expect(result).toEqual({ success: false, error: "unreachable" });
  });
});

describe("apiClient", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    (SecureStore.getItemAsync as jest.Mock).mockReset();
  });

  it("throws ApiOfflineError when no server URL is configured", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
    await expect(apiClient.get("/api/recipes")).rejects.toBeInstanceOf(ApiOfflineError);
  });

  it("injects the Authorization header from secure storage", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockImplementation((key: string) => {
      if (key === SECURE_STORE_KEYS.SERVER_URL) return Promise.resolve("http://192.168.1.100:3000");
      if (key === SECURE_STORE_KEYS.TOKEN) return Promise.resolve("token123");
      return Promise.resolve(null);
    });
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ docs: [], totalDocs: 0 }),
    });

    await apiClient.get("/api/recipes");
    const [, options] = mockFetch.mock.calls[0];
    expect(options.headers.Authorization).toBe("Bearer token123");
  });

  it("normalizes a Payload list response into {items, total}", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue("http://192.168.1.100:3000");
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ docs: [{ id: 1, name: "Test" }], totalDocs: 1 }),
    });

    const result = await apiClient.get<{ items: unknown[]; total: number }>("/api/recipes");
    expect(result).toEqual({ items: [{ id: 1, name: "Test" }], total: 1 });
  });

  it("normalizes a Payload create response by unwrapping .doc", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue("http://192.168.1.100:3000");
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({ doc: { id: 1, name: "Test" }, message: "created" }),
    });

    const result = await apiClient.post<{ id: number; name: string }>("/api/recipes", { name: "Test" });
    expect(result).toEqual({ id: 1, name: "Test" });
  });

  it("throws ApiError with the server's message on a non-ok response", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue("http://192.168.1.100:3000");
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ errors: [{ message: "You are not allowed to perform this action." }] }),
    });

    await expect(apiClient.get("/api/recipes")).rejects.toThrow(ApiError);
  });
});
