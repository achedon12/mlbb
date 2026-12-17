"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useLocale } from "@/i18n/provider";
import { prefix } from "@/i18n/links";

/** Blocks `javascript:` and `data:` addresses coming from the data. */
const SAFE_ADDRESS = /^(?:\/(?!\/)|#|\?|https?:\/\/|mailto:)/i;

export function safeAddress(href: string): string {
  return SAFE_ADDRESS.test(href) ? href : "#";
}

/** Adds the current locale so links skip the proxy redirect. */
export default function Link({ href, ...rest }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  return <NextLink href={typeof href === "string" ? prefix(safeAddress(href), locale) : href} {...rest} />;
}
