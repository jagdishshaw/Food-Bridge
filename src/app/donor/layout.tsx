import { redirect } from "next/navigation";
import { getBackend } from "@/lib/backend";

export const dynamic = "force-dynamic";

export default async function DonorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getBackend().getCurrentUser();
  if (!user) {
    redirect("/login?next=/donor");
  }
  if (user.role !== "donor" && user.role !== "admin") {
    redirect(user.role === "ngo" ? "/ngo" : "/admin");
  }
  return <>{children}</>;
}
