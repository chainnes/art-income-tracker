import { json, requireOwner } from "@/lib/auth";
import { buildDigest } from "@/lib/digest";
import { getSettings, listEarnings, listOpportunities } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const settings = await getSettings(owner.ownerKey);
  const digest = buildDigest({
    opportunities: await listOpportunities(owner.ownerKey, true),
    earnings: await listEarnings(owner.ownerKey),
    frequency: settings.digestFrequency,
  });
  return json({ digest, settings });
}
