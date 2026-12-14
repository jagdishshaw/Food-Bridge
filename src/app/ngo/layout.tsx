import { redirect } from "next/navigation";
import { getBackend } from "@/lib/backend";

export const dynamic = "force-dynamic";

export default async function NgoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getBackend().getCurrentUser();
  if (!user) {
    redirect("/login?next=/ngo");
  }
  if (user.role !== "ngo" && user.role !== "admin") {
    redirect(user.role === "donor" ? "/donor" : "/admin");
  }
  return <>{children}</>;
}
