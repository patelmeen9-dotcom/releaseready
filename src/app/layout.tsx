import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { DataProvider } from "@/lib/data/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReleaseReady | Change & UAT Management",
  description: "A workspace for managing change requests, UAT, and release readiness.",
};

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.variable}>
      <body>
        <DataProvider>
          <AppShell>{children}</AppShell>
        </DataProvider>
      </body>
    </html>
  );
}
