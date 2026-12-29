import {
  authConfigured,
  authEnabled,
  clearSessionCookie,
  createSessionCookie,
  hasValidSession,
  passwordMatches,
  sameOrigin,
  type AuthEnv,
} from "../../src/lib/auth";
import { allowWrite, clientKey } from "../../src/lib/rate-limit";
import { setDb, type SqlDb } from "../../src/lib/db";
import { buildDigest } from "../../src/lib/digest";
import { monthlyTotals } from "../../src/lib/earnings";
import {
  addEarning,
  archiveExpired,
  createManualOpportunity,
  deleteEarning,
  getSettings,
  lastFetch,
  listEarnings,
  listOpportunities,
  refreshSource,
  saveSettings,
  updateOpportunity,
} from "../../src/lib/repo";
import { SOURCES } from "../../src/lib/sources";

type Env = AuthEnv & { DB: D1Database };

const OWNER = "owner";

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers: { "cache-control": "private, no-store", ...headers } });
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const request = context.request;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "") || "/";
  const secure = url.protocol === "https:";

  if (!sameOrigin(request)) return json({ error: "Forbidden" }, 403);

  if (request.method !== "GET" && request.method !== "HEAD") {
    if (!allowWrite(`${clientKey(request)}:${path}`)) {
      return json({ error: "Too many requests. Wait a minute and try again." }, 429);
    }
  }

  if (path === "/api/session" && request.method === "GET") {
    const enabled = authEnabled(context.env);
    return json({
      authEnabled: enabled,
      signedIn: !enabled || (await hasValidSession(request, context.env)),
      configured: !enabled || authConfigured(context.env),
    });
  }

  if (path === "/api/login" && request.method === "POST") {
    if (!authEnabled(context.env)) return json({ ok: true, authEnabled: false });
    if (!authConfigured(context.env)) return json({ error: "Sign-in is not configured yet" }, 503);
    const body = (await request.json().catch(() => ({}))) as { password?: string };
    if (!(await passwordMatches(context.env, String(body.password ?? "")))) {
      return json({ error: "Wrong password" }, 401);
    }
    return json({ ok: true }, 200, { "set-cookie": await createSessionCookie(context.env, secure) });
  }

  if (path === "/api/logout" && request.method === "POST") {
    return json({ ok: true }, 200, { "set-cookie": clearSessionCookie(secure) });
  }

  setDb(context.env.DB as unknown as SqlDb);

  try {
    if (path === "/api/opportunities" && request.method === "GET") {
      await archiveExpired(OWNER);
      const items = await listOpportunities(OWNER, url.searchParams.get("archived") === "1");
      return json({ items });
    }

    if (path === "/api/opportunities" && request.method === "POST") {
      const body = (await request.json()) as Record<string, unknown>;
      if (body.action === "refresh") {
        const sourceId = String(body.source ?? "");
        const result = await refreshSource(OWNER, sourceId);
        return json(result);
      }
      const item = await createManualOpportunity(OWNER, {
        title: String(body.title ?? ""),
        category: String(body.category ?? ""),
        link: String(body.link ?? ""),
        deadline: body.deadline ? String(body.deadline) : null,
        payOrCost: String(body.payOrCost ?? ""),
        phPayoutMethod: String(body.phPayoutMethod ?? ""),
        notes: String(body.notes ?? ""),
      });
      return json({ item }, 201);
    }

    const opportunityMatch = path.match(/^\/api\/opportunities\/([^/]+)$/);
    if (opportunityMatch && request.method === "PATCH") {
      const body = (await request.json()) as Record<string, unknown>;
      const item = await updateOpportunity(OWNER, opportunityMatch[1], {
        status: body.status ? String(body.status) : undefined,
        notes: body.notes !== undefined ? String(body.notes) : undefined,
        archived: typeof body.archived === "boolean" ? body.archived : undefined,
      });
      if (!item) return json({ error: "Not found" }, 404);
      return json({ item });
    }

    if (path === "/api/earnings" && request.method === "GET") {
      const items = await listEarnings(OWNER);
      return json({ items, months: monthlyTotals(items) });
    }

    if (path === "/api/earnings" && request.method === "POST") {
      const body = (await request.json()) as Record<string, unknown>;
      const item = await addEarning(OWNER, {
        earnedOn: String(body.earnedOn ?? ""),
        source: String(body.source ?? ""),
        amount: Number(body.amount),
        currency: String(body.currency ?? "PHP"),
        platform: String(body.platform ?? ""),
        notes: String(body.notes ?? ""),
      });
      return json({ item }, 201);
    }

    const earningMatch = path.match(/^\/api\/earnings\/([^/]+)$/);
    if (earningMatch && request.method === "DELETE") {
      const ok = await deleteEarning(OWNER, earningMatch[1]);
      if (!ok) return json({ error: "Not found" }, 404);
      return new Response(null, { status: 204, headers: { "cache-control": "private, no-store" } });
    }

    if (path === "/api/digest" && request.method === "GET") {
      const settings = await getSettings(OWNER);
      const digest = buildDigest({
        opportunities: await listOpportunities(OWNER, true),
        earnings: await listEarnings(OWNER),
        frequency: settings.digestFrequency,
      });
      return json({ digest, settings });
    }

    if (path === "/api/settings" && request.method === "GET") {
      return json({ settings: await getSettings(OWNER) });
    }

    if (path === "/api/settings" && request.method === "POST") {
      const body = (await request.json()) as Record<string, unknown>;
      const frequency = body.digestFrequency === "daily" ? "daily" : "weekly";
      await saveSettings(OWNER, frequency, String(body.digestEmail ?? "").trim());
      return json({ settings: await getSettings(OWNER) });
    }

    if (path === "/api/sources" && request.method === "GET") {
      return json({
        sources: SOURCES.map((source) => ({
          id: source.id,
          name: source.name,
          homepage: source.homepage,
          terms: source.terms,
        })),
        last: await lastFetch(OWNER),
      });
    }

    return json({ error: "Not found" }, 404);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Request failed" }, 400);
  }
};
