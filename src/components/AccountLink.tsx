import Link from "next/link";
import { CircleUserRound } from "lucide-react";

/** Header button to the signed-in user's account page, visible on every screen size. */
export function AccountLink({ label }: { label: string }) {
  return (
    <Link
      href="/account"
      aria-label={label}
      title={label}
      className="grid size-11 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-violet-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
    >
      <CircleUserRound className="size-5" aria-hidden />
    </Link>
  );
}
