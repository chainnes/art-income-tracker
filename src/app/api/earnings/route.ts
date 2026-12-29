import { json, requireOwner } from "@/lib/auth";
import { monthlyTotals } from "@/lib/earnings";
import { addEarning, listEarnings } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const items = await listEarnings(owner.ownerKey);
  return json({ items, months: monthlyTotals(items) });
}

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json()) as Record<string, unknown>;
  try {
    const item = await addEarning(owner.ownerKey, {
      earnedOn: String(body.earnedOn ?? ""),
      source: String(body.source ?? ""),
      amount: Number(body.amount),
      currency: String(body.currency ?? "PHP"),
      platform: String(body.platform ?? ""),
      notes: String(body.notes ?? ""),
    });
    return json({ item }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not save" }, 400);
  }
}
