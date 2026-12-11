import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_BODY_BYTES, onRequestPost } from "../../functions/api/veeam-proxy";

const PROXY_URL = "https://app.example.com/api/veeam-proxy";

function makeRequest(
  body: string,
  headers: Record<string, string> = {},
): Request {
  return new Request(PROXY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

describe("veeam-proxy onRequestPost", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("forwards a valid same-origin request and returns the upstream JSON", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );

    const response = await onRequestPost({
      request: makeRequest(JSON.stringify({ sourceTB: 1 }), {
        Origin: "https://app.example.com",
      }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("rejects a cross-origin request without calling upstream", async () => {
    const response = await onRequestPost({
      request: makeRequest("{}", { Origin: "https://evil.example" }),
    });

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a non-JSON content type", async () => {
    const response = await onRequestPost({
      request: makeRequest("{}", { "Content-Type": "text/plain" }),
    });

    expect(response.status).toBe(415);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON with 400", async () => {
    const response = await onRequestPost({ request: makeRequest("{nope") });

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a JSON body that is not an object", async () => {
    const response = await onRequestPost({ request: makeRequest("[1,2]") });

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an oversized body with 413", async () => {
    const big = JSON.stringify({ pad: "x".repeat(MAX_BODY_BYTES) });
    const response = await onRequestPost({ request: makeRequest(big) });

    expect(response.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 502 when upstream is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    const response = await onRequestPost({ request: makeRequest("{}") });

    expect(response.status).toBe(502);
  });

  it("returns 502 when upstream replies with non-JSON", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 200 }));

    const response = await onRequestPost({ request: makeRequest("{}") });

    expect(response.status).toBe(502);
  });

  it("passes through an upstream error status", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "bad" }), { status: 422 }),
    );

    const response = await onRequestPost({ request: makeRequest("{}") });

    expect(response.status).toBe(422);
  });
});
