import { redirect } from "next/navigation";
import { getBackend } from "@/lib/backend";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getBackend().getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (user.role !== "admin") {
    redirect(user.role === "donor" ? "/donor" : "/ngo");
  }
  return <>{children}</>;
}
