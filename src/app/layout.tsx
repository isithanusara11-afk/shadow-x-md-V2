import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Shell from "@/components/Shell";

export const metadata: Metadata = {
  title: "Shadow X MD — WhatsApp Bot Panel",
  description:
    "Shadow X MD WhatsApp bot: number pairing, button commands and a FitGirl repack part downloader.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="si">
      <body className="text-slate-100 antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
