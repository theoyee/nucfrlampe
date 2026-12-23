import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Admin Dashboard — NUCFRLANMPE",
    template: "%s | NUCFRLANMPE Admin",
  },
  description:
    "Authorised administrative portal for managing NUCFRLANMPE website content.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-paper text-ink">{children}</div>;
}
