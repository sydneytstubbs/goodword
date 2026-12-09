import NextLink from "next/link";
import { cn } from "@/lib/cn";
import type { Person } from "./types";

/** A person's name, linking to their good words you can see (PRD F8); a 44px target. */
export function PersonLink({ person, className }: { person: Person; className?: string }) {
  return (
    <NextLink
      href={`/people/${person.id}`}
      className={cn("inline-flex min-h-target items-center rounded-control text-body-strong text-default underline-offset-4 hover:underline", className)}
    >
      {person.name}
    </NextLink>
  );
}
