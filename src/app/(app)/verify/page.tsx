import { redirect } from "next/navigation";

// The ID document is now step 3 of the technician application.
export default function VerifyPage() {
  redirect("/apply");
}
