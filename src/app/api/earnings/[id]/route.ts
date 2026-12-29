import { json, requireOwner } from "@/lib/auth";
import { deleteEarning } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const { id } = await context.params;
  const ok = await deleteEarning(owner.ownerKey, id);
  if (!ok) return json({ error: "Not found" }, 404);
  return new Response(null, { status: 204, headers: { "cache-control": "private, no-store" } });
}
