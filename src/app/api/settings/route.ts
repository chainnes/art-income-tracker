import { json, requireOwner } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  return json({ settings: await getSettings(owner.ownerKey), viewer: { name: owner.name, simulated: owner.simulated } });
}

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json()) as Record<string, unknown>;
  const frequency = body.digestFrequency === "daily" ? "daily" : "weekly";
  const email = String(body.digestEmail ?? "").trim();
  await saveSettings(owner.ownerKey, frequency, email);
  return json({ settings: await getSettings(owner.ownerKey) });
}
