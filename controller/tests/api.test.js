import { describe, expect, it, vi } from "vitest";

import { createApi } from "../backend/api";

describe("backend API authentication", () => {
  it("does not send a request when Clerk has no session token", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue();
    const api = createApi(async () => null);

    await expect(api.get("/me/desk")).rejects.toThrow("Invalid or missing session token");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the Clerk token as a bearer token", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const api = createApi(async () => "session-token");

    await api.get("/me/desk");

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/me/desk"),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer session-token" }),
      }),
    );
  });
});
