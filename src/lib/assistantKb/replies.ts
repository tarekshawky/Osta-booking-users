import { API_BASE } from "@/lib/cms";
import { setReplies } from "./engine";

let loading: Promise<void> | null = null;

/** Takes the texts the admin changed, once per visit. If the admin cannot be reached the built-in texts stay, and it is tried again. */
export function loadReplies(): Promise<void> {
  loading ??= (async () => {
    try {
      const res = await fetch(`${API_BASE}/assistant/content`, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) throw new Error(String(res.status));
      setReplies(((await res.json()) as { data?: { replies?: unknown } }).data?.replies);
    } catch {
      loading = null;
    }
  })();
  return loading;
}
