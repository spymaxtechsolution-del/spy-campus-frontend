import * as React from "react";

const PRODUCTION_ORIGIN = "https://spycampus.in";

export interface PageMetaOptions {
  title: string;
  description?: string;
  canonicalPath?: string;
  robots?: "index, follow" | "noindex, nofollow";
}

function upsertMetaTag(attrName: "name" | "property", attrValue: string, content: string) {
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Updates document title, SEO meta tags, robots directives, canonical URL,
 * and Open Graph / Twitter metadata for the current route.
 */
export function usePageMeta({
  title,
  description,
  canonicalPath,
  robots = "index, follow",
}: PageMetaOptions) {
  React.useEffect(() => {
    document.title = title;
    upsertMetaTag("name", "robots", robots);
    upsertMetaTag("name", "googlebot", robots);
    upsertMetaTag("property", "og:title", title);
    upsertMetaTag("name", "twitter:title", title);

    if (description) {
      upsertMetaTag("name", "description", description);
      upsertMetaTag("property", "og:description", description);
      upsertMetaTag("name", "twitter:description", description);
    }

    if (canonicalPath !== undefined) {
      const normalized = canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`;
      const fullUrl = `${PRODUCTION_ORIGIN}${normalized}`;
      upsertCanonical(fullUrl);
      upsertMetaTag("property", "og:url", fullUrl);
    }
  }, [title, description, canonicalPath, robots]);
}
