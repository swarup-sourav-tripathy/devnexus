import type { Metadata } from "next";
import "./globals.css";

import { AppProviders } from "@/providers/app-providers";
import { Toaster } from "@/components/ui/toaster";
import Nav from "@/components/Navbar/Nav";
import { Analytics } from "@vercel/analytics/react";

export const metadata: Metadata = {
  title: "DevNexus AI",
  description:
    "An AI-powered developer community, knowledge-sharing platform and workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <AppProviders>
          <Nav />
          {children}
          <Toaster />
          <Analytics />
        </AppProviders>
      </body>
    </html>
  );
}