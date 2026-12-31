"use client";

import type { ReactNode } from "react";
import { PrimeReactProvider } from "primereact/api";

import { ThemeProvider } from "./theme-provider";
import { QueryProvider } from "./query-provider";
import { AuthProvider } from "./auth-provider";
import { ChatProvider } from "./chat-provider";

export function AppProviders({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <PrimeReactProvider>
      <ThemeProvider
        attribute={["class", "data-theme"]}
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <QueryProvider>
          <AuthProvider>
            <ChatProvider>
              {children}
            </ChatProvider>
          </AuthProvider>
        </QueryProvider>
      </ThemeProvider>
    </PrimeReactProvider>
  );
}
