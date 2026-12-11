const VEEAM_API_URL = "https://calculator.veeam.com/vse/api/VmAgent";

/** The sizing payload is a few hundred bytes; anything far larger is abuse. */
export const MAX_BODY_BYTES = 16 * 1024;
const UPSTREAM_TIMEOUT_MS = 10_000;

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function errorResponse(message: string, status: number): Response {
  return jsonResponse({ error: message }, status);
}

/**
 * The proxy is only ever called same-origin by the SPA. A browser request from
 * any other site carries a foreign Origin header and is rejected.
 */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  if (origin === null) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function onRequestPost(context: {
  request: Request;
}): Promise<Response> {
  const { request } = context;

  if (!isSameOrigin(request)) {
    return errorResponse("Cross-origin requests are not allowed.", 403);
  }

  const contentType = request.headers.get("Content-Type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return errorResponse("Content-Type must be application/json.", 415);
  }

  const declaredLength = Number(request.headers.get("Content-Length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) {
    return errorResponse("Request body too large.", 413);
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    return errorResponse("Request body too large.", 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }
  if (!isPlainObject(body)) {
    return errorResponse("Request body must be a JSON object.", 400);
  }

  let upstream: Response;
  try {
    upstream = await fetch(VEEAM_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return errorResponse("Sizing service is unreachable.", 502);
  }

  let data: unknown;
  try {
    data = await upstream.json();
  } catch {
    return errorResponse("Sizing service returned an invalid response.", 502);
  }

  return jsonResponse(data, upstream.ok ? 200 : upstream.status);
}
