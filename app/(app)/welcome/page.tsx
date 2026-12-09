import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StandalonePage } from "@/components/domain/standalone-page";
import { safeNext } from "@/lib/auth/paths";
import { requireUser } from "@/lib/auth/session";
import { t } from "@/lib/messages";
import { WelcomeForm } from "./welcome-form";

export const metadata: Metadata = { title: "Welcome · Good Word" };

export default async function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : undefined);
  const { user, profile } = await requireUser("/welcome");
  if (profile?.onboarded_at && profile.display_name) redirect(next);

  // Prefilled from Google when available.
  const meta = user.user_metadata as { full_name?: string; name?: string };
  const initialName = (meta.full_name ?? meta.name ?? "").trim().slice(0, 30);

  return (
    <StandalonePage>
      <h1 className="text-display-m text-default">{t("auth.welcome.title")}</h1>
      <WelcomeForm next={next} initialName={initialName} />
    </StandalonePage>
  );
}
