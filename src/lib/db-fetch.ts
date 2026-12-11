import "server-only";
import { Agent, fetch as undiciFetch } from "undici";

// The server code runs far from the database, so opening a fresh HTTPS connection costs several round trips.
// Node's built-in fetch drops idle connections after 4 seconds; this keeps database (PostgREST) connections
// open for 30 seconds, so the next page a visitor opens reuses them. Storage requests keep the default fetch.
const agent = new Agent({ keepAliveTimeout: 30_000, keepAliveMaxTimeout: 30_000 });

const SOCKET_CODES = new Set(["UND_ERR_SOCKET", "UND_ERR_CLOSED", "ECONNRESET", "EPIPE"]);

function isSocketError(e: unknown) {
  const code = (e as { cause?: { code?: string } } | null)?.cause?.code;
  return !!code && SOCKET_CODES.has(code);
}

export const dbFetch: typeof fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!url.includes("/rest/v1/")) return fetch(input, init);
  const method = (init?.method ?? (typeof input === "object" && "method" in input ? input.method : "GET")).toUpperCase();
  try {
    return (await undiciFetch(input as never, { ...(init as object), dispatcher: agent })) as unknown as Response;
  } catch (e) {
    // A connection the server closed while the function was frozen. Reads are safe to repeat on a fresh one.
    if ((method === "GET" || method === "HEAD") && isSocketError(e)) return fetch(input, init);
    throw e;
  }
};
