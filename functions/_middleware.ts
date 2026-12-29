import { authEnabled, hasValidSession, type AuthEnv } from "../src/lib/auth";

type Env = AuthEnv & { ASSETS: Fetcher };

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  if (!authEnabled(context.env)) return context.next();
  if (url.pathname === "/api/login" || url.pathname === "/api/session") return context.next();
  if (!url.pathname.startsWith("/api/")) return context.next();

  const signedIn = await hasValidSession(context.request, context.env);
  if (!signedIn) {
    return Response.json({ error: "Sign in required" }, { status: 401, headers: { "cache-control": "private, no-store" } });
  }
  return context.next();
};
