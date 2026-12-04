import type { NextRequest } from "next/server";

/**
 * Single server-side path from the browser to the FastAPI service.
 *
 * The browser only ever calls this origin (`/api/...`); the service address and
 * every provider key stay on the server. This replaces the dead rewrite that
 * pointed `/api/*` at FastAPI while the client called FastAPI directly.
 *
 * Bodies are streamed as bytes, so JSON, multipart uploads and binary payloads
 * work without per-endpoint code.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPSTREAM = (process.env.FASTAPI_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

/** Headers that describe the connection itself and must not be forwarded. */
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

function isSameOrigin(url: string, base: URL): boolean {
  try {
    const resolved = new URL(url, base);
    return resolved.origin === new URL(UPSTREAM).origin;
  } catch {
    return false;
  }
}

async function proxy(request: NextRequest, path: string[]): Promise<Response> {
  const target = new URL(`${UPSTREAM}/${path.join("/")}`);
  target.search = request.nextUrl.search;

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) headers.set(key, value);
  });

  const hasBody = !["GET", "HEAD"].includes(request.method);
  const body = hasBody ? await request.arrayBuffer() : undefined;

  const send = (url: URL): Promise<Response> =>
    fetch(url, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
    });

  let upstream: Response;
  try {
    upstream = await send(target);

    // FastAPI answers some paths with a trailing-slash redirect (for example
    // `/questions` → `/questions/`). Follow it here, once, so the browser never
    // receives an internal URL and Next's own trailing-slash normalisation can
    // never ping-pong with it.
    const location = upstream.headers.get("location");
    if (REDIRECT_STATUSES.has(upstream.status) && location && isSameOrigin(location, target)) {
      upstream = await send(new URL(location, target));
    }
  } catch (error) {
    // The service being down is a 503 for the app, not a 500 crash in the BFF.
    const reason = error instanceof Error ? error.message : "unreachable";
    return Response.json(
      {
        error: {
          code: "upstream_unavailable",
          message: `API service is not reachable: ${reason}`,
        },
      },
      { status: 503 },
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP.has(lower) || lower === "content-encoding") return;
    responseHeaders.set(key, value);
  });

  if (path.join("/") === "careerverse/python-worker.js" && upstream.ok) {
    const host = request.headers.get("host") ?? "";
    const runtime = /^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::\d+)?$/i.test(host)
      ? `${request.nextUrl.protocol}//${host}/careerverse/vendor/pyodide/`
      : "'none'";
    responseHeaders.set(
      "content-security-policy",
      `connect-src ${runtime}; script-src ${runtime} 'wasm-unsafe-eval'; worker-src 'none'`,
    );
  }

  // Any redirect we did not follow (e.g. one pointing at a different path) must
  // still stay same-origin, otherwise the browser would leave the proxy.
  const remaining = upstream.headers.get("location");
  if (remaining && isSameOrigin(remaining, target)) {
    const resolved = new URL(remaining, target);
    responseHeaders.set("location", `/api${resolved.pathname}${resolved.search}`);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

type RouteContext = { params: Promise<{ path: string[] }> };

async function handler(request: NextRequest, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  return proxy(request, path);
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const HEAD = handler;
