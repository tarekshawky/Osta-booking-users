"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useLangOrDefault } from "@/lib/language-context";
import { localizePath } from "@/lib/localePath";

// next/link that keeps the visitor in their language: while the page is Arabic, links to pages go to /ar/<page>.
// Outside links, files and pictures are left as they are.
export default function Link({ href, ...rest }: ComponentProps<typeof NextLink>) {
  const lang = useLangOrDefault();
  if (typeof href === "string") return <NextLink {...rest} href={localizePath(href, lang)} />;
  return <NextLink {...rest} href={href.pathname ? { ...href, pathname: localizePath(href.pathname, lang) } : href} />;
}
