import type { Metadata } from "next";
import "./globals.css";
import { getBackend } from "@/lib/backend";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "FoodBridge — Surplus Food Connector for Donors & Verified NGOs",
  description:
    "Redirect safe surplus food from hostels, wedding halls, and restaurants to verified nearby NGOs in under 60 seconds.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const backend = getBackend();
  const user = await backend.getCurrentUser();

  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#faf8f3] text-[#17231b]">
        <Navbar initialUser={user} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
