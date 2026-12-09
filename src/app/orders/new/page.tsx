import { langHref } from "@/lib/serverLang";
import { redirect } from "next/navigation";

// Booking no longer needs an account: every old link to this address lands on the quick form.
export default async function NewOrderPage() {
  redirect(await langHref("/book"));
}
