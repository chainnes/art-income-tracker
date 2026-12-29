import { hasValidSession, type AuthEnv } from "../src/lib/auth";

type Env = AuthEnv & { ASSETS: Fetcher };

function isPublicAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/assets/") ||
    pathname === "/login" ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg" ||
    pathname.endsWith(".css") ||
    pathname.endsWith(".js") ||
    pathname.endsWith(".svg") ||
    pathname.endsWith(".map")
  );
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  if (url.pathname === "/api/login" || url.pathname === "/api/session") return context.next();
  if (isPublicAsset(url.pathname)) return context.next();

  const signedIn = await hasValidSession(context.request, context.env);
  if (url.pathname.startsWith("/api/")) {
    if (!signedIn) {
      return Response.json({ error: "Sign in required" }, { status: 401, headers: { "cache-control": "private, no-store" } });
    }
    return context.next();
  }

  return context.next();
};
