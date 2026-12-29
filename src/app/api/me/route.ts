import { json, requireOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  return json({ name: owner.name || "Chai", simulated: owner.simulated });
}
