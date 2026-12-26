import type { AssistantLink, AssistantMatch } from "@/lib/assistant";
import { NEW_TALK, type Answer, type Talk } from "@/lib/assistantKb/engine";

// The talk with the assistant, shared by the floating button and the troubleshooting page and kept while the tab is open.
// Kept in the visitor's browser only: saving conversations on the server is a later step.
export type ChatItem = Answer & { id: number; me?: boolean; matches?: AssistantMatch[]; links?: AssistantLink[] };
export type Chat = { items: ChatItem[]; talk: Talk };

const KEY = "osta-chat";
const EMPTY: Chat = { items: [], talk: NEW_TALK };
let cache: Chat | null = null;
const listeners = new Set<() => void>();

export const chatStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  get(): Chat {
    if (cache) return cache;
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as Chat | null;
      cache = saved && Array.isArray(saved.items) && saved.talk ? saved : EMPTY;
    } catch {
      cache = EMPTY;
    }
    return cache;
  },
  server: () => EMPTY,
  add(item: Omit<ChatItem, "id">, talk?: Talk) {
    const now = chatStore.get();
    const id = (now.items.at(-1)?.id ?? 0) + 1;
    cache = { items: [...now.items, { ...item, id }].slice(-40), talk: talk ?? now.talk };
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(cache));
    } catch {
      // Storage blocked: the talk lasts until the page is left.
    }
    listeners.forEach((l) => l());
  },
};
