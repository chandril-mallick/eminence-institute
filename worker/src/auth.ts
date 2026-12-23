// Firebase ID-token verification in the Worker (no Admin SDK needed):
// RS256 signature against Google's public JWKS for securetoken, plus
// issuer / audience / expiry / provider checks. See Firebase docs
// "Verify ID tokens using a third-party JWT library".
const JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

export interface StudentIdentity {
  uid: string;
  email: string;
  name: string;
}

interface Jwk { kid: string; kty: string; n: string; e: string; alg?: string }
type FetchJwks = () => Promise<{ keys: Jwk[]; maxAgeSec: number }>;

let cache: { keys: Jwk[]; expiresAt: number } | null = null;

async function defaultFetchJwks(): Promise<{ keys: Jwk[]; maxAgeSec: number }> {
  const res = await fetch(JWKS_URL);
  if (!res.ok) throw new Error("jwks fetch failed");
  const cc = res.headers.get("cache-control") ?? "";
  const m = /max-age=(\d+)/.exec(cc);
  const body = (await res.json()) as { keys: Jwk[] };
  return { keys: body.keys, maxAgeSec: m ? Number(m[1]) : 3600 };
}

function b64urlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=");
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function b64urlToJson(s: string): Record<string, unknown> {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));
}

export class AuthError extends Error {
  status = 401;
}

/** Verify a Firebase ID token for `projectId`. Throws AuthError on any
 *  failure. `fetchJwks` is injectable for tests. */
export async function verifyFirebaseIdToken(
  token: string,
  projectId: string,
  fetchJwks: FetchJwks = defaultFetchJwks,
  nowSec: number = Math.floor(Date.now() / 1000),
): Promise<StudentIdentity> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new AuthError("malformed token");
  let header: Record<string, unknown>, payload: Record<string, unknown>;
  try {
    header = b64urlToJson(parts[0]);
    payload = b64urlToJson(parts[1]);
  } catch { throw new AuthError("malformed token"); }
  if (header.alg !== "RS256" || typeof header.kid !== "string")
    throw new AuthError("unsupported token algorithm");

  if (!cache || cache.expiresAt < Date.now() || !cache.keys.some((k) => k.kid === header.kid)) {
    const { keys, maxAgeSec } = await fetchJwks();
    cache = { keys, expiresAt: Date.now() + Math.max(60, maxAgeSec) * 1000 };
  }
  const jwk = cache.keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new AuthError("unknown signing key");
  const key = await crypto.subtle.importKey(
    "jwk",
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5", key,
    b64urlToBytes(parts[2]) as BufferSource,
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`) as BufferSource,
  );
  if (!ok) throw new AuthError("bad signature");

  if (payload.iss !== `https://securetoken.google.com/${projectId}`)
    throw new AuthError("wrong issuer");
  if (payload.aud !== projectId) throw new AuthError("wrong audience");
  if (typeof payload.exp !== "number" || payload.exp <= nowSec)
    throw new AuthError("token expired");
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300)
    throw new AuthError("token issued in the future");
  if (typeof payload.sub !== "string" || !payload.sub)
    throw new AuthError("missing subject");
  const firebase = payload.firebase as { sign_in_provider?: string } | undefined;
  // Email/password only — same rule as firestore.rules. Anonymous/Google
  // tokens are rejected even if enabled in the console.
  if (firebase?.sign_in_provider !== "password")
    throw new AuthError("email/password sign-in required");
  if (typeof payload.email !== "string" || !payload.email)
    throw new AuthError("missing email");
  return {
    uid: payload.sub,
    email: payload.email.toLowerCase(),
    name: typeof payload.name === "string" ? payload.name : "",
  };
}
