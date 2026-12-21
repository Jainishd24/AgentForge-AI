"use client";
import { ThemeProvider as Themes } from "next-themes";
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <Themes
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      {children}
    </Themes>
  );
}
