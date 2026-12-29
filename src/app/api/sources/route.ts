import { json, requireOwner } from "@/lib/auth";
import { lastFetch } from "@/lib/repo";
import { SOURCES } from "@/lib/sources";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const last = await lastFetch(owner.ownerKey);
  return json({
    sources: SOURCES.map((source) => ({
      id: source.id,
      name: source.name,
      homepage: source.homepage,
      terms: source.terms,
    })),
    last,
  });
}
