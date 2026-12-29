import { json, requireOwner } from "@/lib/auth";
import { updateOpportunity } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;
  const item = await updateOpportunity(owner.ownerKey, id, {
    status: body.status ? String(body.status) : undefined,
    notes: body.notes !== undefined ? String(body.notes) : undefined,
    archived: typeof body.archived === "boolean" ? body.archived : undefined,
  });
  if (!item) return json({ error: "Not found" }, 404);
  return json({ item });
}
