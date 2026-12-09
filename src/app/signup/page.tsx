import { langHref } from "@/lib/serverLang";
import { redirect } from "next/navigation";

// Customer accounts can no longer be created: booking needs none.
export default async function SignupPage() {
  redirect(await langHref("/book"));
}
