import { redirect } from "next/navigation";
import { getBackend } from "@/lib/backend";
import { NgoDashboardClient } from "@/components/NgoDashboardClient";

export const dynamic = "force-dynamic";

export default async function NgoPage() {
  const user = await getBackend().getCurrentUser();
  if (!user) {
    redirect("/login?next=/ngo");
  }
  return <NgoDashboardClient user={user} />;
}
