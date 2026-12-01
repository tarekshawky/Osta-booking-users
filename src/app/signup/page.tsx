import { redirect } from "next/navigation";

// Customer accounts can no longer be created: booking needs none.
export default function SignupPage() {
  redirect("/book");
}
