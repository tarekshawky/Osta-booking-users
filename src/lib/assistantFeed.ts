import { API_BASE } from "@/lib/cms";
import { ASSISTANT_ON } from "@/lib/assistantSwitch";

// Server side: whether the admin has the assistant on. Cached with the site settings, so a change shows within 5 minutes
// (at once when the admin can ping this site). Stays on if the admin cannot be asked.
export async function assistantShown(): Promise<boolean> {
  if (!ASSISTANT_ON) return false;
  try {
    const res = await fetch(`${API_BASE}/assistant/content`, { next: { revalidate: 300, tags: ["site"] }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return true;
    return ((await res.json()) as { data?: { enabled?: boolean } }).data?.enabled !== false;
  } catch {
    return true;
  }
}
