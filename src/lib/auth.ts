const COOKIE = "ait_session";
const encoder = new TextEncoder();

export type AuthEnv = {
  AUTH_ENABLED?: string;
  OWNER_PASSWORD?: string;
  SESSION_SECRET?: string;
};

export function authEnabled(env: AuthEnv): boolean {
  return env.AUTH_ENABLED?.trim().toLowerCase() === "true";
}

function bytesToHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hmac(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return bytesToHex(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

function timingSafeEqual(left: string, right: string): boolean {
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function authConfigured(env: AuthEnv): boolean {
  return Boolean(env.OWNER_PASSWORD?.trim() && env.SESSION_SECRET?.trim());
}

export async function passwordMatches(env: AuthEnv, password: string): Promise<boolean> {
  const expected = env.OWNER_PASSWORD ?? "";
  const left = await hmac(env.SESSION_SECRET ?? "missing", password);
  const right = await hmac(env.SESSION_SECRET ?? "missing", expected);
  return timingSafeEqual(left, right);
}

export async function createSessionCookie(env: AuthEnv, secure: boolean): Promise<string> {
  const expires = Date.now() + 1000 * 60 * 60 * 24 * 14;
  const payload = `owner.${expires}`;
  const signature = await hmac(env.SESSION_SECRET ?? "", payload);
  const parts = [`${COOKIE}=${payload}.${signature}`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=1209600"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(secure: boolean): string {
  const parts = [`${COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export async function hasValidSession(request: Request, env: AuthEnv): Promise<boolean> {
  if (!authEnabled(env)) return true;
  if (!authConfigured(env)) return false;
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)ait_session=([^;]+)/);
  if (!match) return false;
  const value = decodeURIComponent(match[1]);
  const split = value.lastIndexOf(".");
  if (split < 0) return false;
  const payload = value.slice(0, split);
  const signature = value.slice(split + 1);
  const [role, expiresRaw] = payload.split(".");
  const expires = Number(expiresRaw);
  if (role !== "owner" || !Number.isFinite(expires) || expires < Date.now()) return false;
  const expected = await hmac(env.SESSION_SECRET ?? "", payload);
  return timingSafeEqual(signature, expected);
}

export function sameOrigin(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin" || request.headers.get("sec-fetch-site") === "none";
  return origin === new URL(request.url).origin;
}
