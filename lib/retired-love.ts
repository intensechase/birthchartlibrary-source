// Love articles taken down, and where each address now goes (next.config.ts sends
// readers there; the sitemap and every list of articles leave these out).
// Temporary redirects; an article comes back by deleting its line here.
export const RETIRED_LOVE: Record<string, string> = {
  // Empty since 2026-12-06: every couple rewritten with sourced dates (owner OK).
}

export const loveLive = (slug: string) => !(slug in RETIRED_LOVE)
