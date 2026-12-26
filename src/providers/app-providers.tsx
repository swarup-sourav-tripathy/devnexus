"use client";

import type { ReactNode } from "react";
import { PrimeReactProvider } from "primereact/api";

import { ThemeProvider } from "./theme-provider";
import { QueryProvider } from "./query-provider";
import { AuthProvider } from "./auth-provider";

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
            {children}
          </AuthProvider>
        </QueryProvider>
      </ThemeProvider>
    </PrimeReactProvider>
  );
}
