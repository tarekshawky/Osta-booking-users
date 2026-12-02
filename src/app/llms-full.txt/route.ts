import { fetchTechnical, textResponse } from "@/lib/technical";

// The long version of llms.txt. Read from the admin on every request (cached for a minute), never frozen at build time.
export const dynamic = "force-dynamic";

export async function GET() {
  return textResponse((await fetchTechnical()).llmsFull);
}
