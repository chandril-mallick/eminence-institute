"use client";
import Link from "next/link";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

/** Astryx (Meta design system) provider for the whole Eminence website.
 *  Neutral theme, light only — the institute site is a light premium design
 *  and must not flip with the visitor's OS dark-mode setting. */
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Theme theme={neutralTheme} mode="light">
      <LinkProvider component={Link}>{children}</LinkProvider>
    </Theme>
  );
}
