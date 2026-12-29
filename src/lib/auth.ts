import { requireIdentity } from "../../cursor/identity.js";

export type Owner = {
  ownerKey: string;
  name: string;
  email: string;
  simulated: boolean;
};

export async function requireOwner(request: Request): Promise<Owner | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return Response.json({ error: "forbidden" }, { status: 403, headers: { "cache-control": "private, no-store" } });
  }
  const stage = identity.stage === "preview" ? "preview" : "production";
  return {
    ownerKey: `${stage}:${identity.sub}`,
    name: identity.name,
    email: identity.email,
    simulated: identity.simulated,
  };
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "cache-control": "private, no-store" } });
}
