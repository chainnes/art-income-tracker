import { json, requireOwner } from "@/lib/auth";
import { archiveExpired, createManualOpportunity, listOpportunities, refreshOpportunities } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  await archiveExpired(owner.ownerKey);
  const url = new URL(request.url);
  const includeArchived = url.searchParams.get("archived") === "1";
  const items = await listOpportunities(owner.ownerKey, includeArchived);
  return json({ items });
}

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json()) as Record<string, unknown>;
  if (body.action === "refresh") {
    const result = await refreshOpportunities(owner.ownerKey);
    return json(result);
  }
  try {
    const item = await createManualOpportunity(owner.ownerKey, {
      title: String(body.title ?? ""),
      category: String(body.category ?? ""),
      link: String(body.link ?? ""),
      deadline: body.deadline ? String(body.deadline) : null,
      payOrCost: String(body.payOrCost ?? ""),
      phPayoutMethod: String(body.phPayoutMethod ?? ""),
      notes: String(body.notes ?? ""),
    });
    return json({ item }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not save" }, 400);
  }
}
