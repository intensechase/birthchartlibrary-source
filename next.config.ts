import type { NextConfig } from 'next'
import { withSentryConfig } from '@sentry/nextjs/config'
import { RETIRED_LOVE } from './lib/retired-love'
import { BLOG_MOVED } from './lib/blog-moved'

// Zodiac order, matching SIGN_ORDER in the compatibility pages.
const COMPAT_SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']

// One CSP for the whole site; only frame-ancestors differs between the
// widget (/embed/*) and every other page.
function csp(frameAncestors: string): string {
  return [
    "default-src 'self'",
    // next dev needs eval for fast refresh; production never gets it.
    `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''} https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com https://challenges.cloudflare.com https://pagead2.googlesyndication.com https://adservice.google.com https://www.googleadservices.com https://tpc.googlesyndication.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com https://*.clarity.ms`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https://upload.wikimedia.org https://www.google-analytics.com https://www.googletagmanager.com https://covers.openlibrary.org https://*.archive.org https://m.media-amazon.com https://images-na.ssl-images-amazon.com https://pagead2.googlesyndication.com https://www.google.com https://googleads.g.doubleclick.net https://*.adtrafficquality.google https://*.clarity.ms",
    "connect-src 'self' https://nominatim.openstreetmap.org https://www.google-analytics.com https://analytics.google.com https://cloudflareinsights.com https://challenges.cloudflare.com https://pagead2.googlesyndication.com https://adservice.google.com https://*.adtrafficquality.google https://*.sentry.io https://fundingchoicesmessages.google.com https://*.clarity.ms",
    "worker-src blob:",
    "frame-src 'self' https://challenges.cloudflare.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://www.google.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com",
    `frame-ancestors ${frameAncestors}`,
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    // Keep ISR-regenerated pages in the in-memory cache only (default 50 MB
    // LRU), not written into the container. With ~54k celebrity pages being
    // crawled, .next/server grew by GBs between deploys (8.5 GB on
    // 2026-10-13) and pushed Helsinki's disk to 81% — the same pattern that
    // crashed Postgres twice at 100%. Cloudflare serves most celeb pages from
    // its edge cache, so the extra regenerations on cache misses are cheap.
    isrFlushToDisk: false,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'upload.wikimedia.org' },
    ],
    // 1-year browser cache on optimized images. Combined with the
    // immutable Cache-Control header added below, browsers stop
    // revalidating every cached image — used to be must-revalidate
    // which forced an origin RT per image on cold visitors.
    minimumCacheTTL: 31536000,
    // Curated candidate widths. The previous defaults emitted srcSet
    // entries up to 3840w even for 144×144 thumbs, wasting bytes and
    // forcing the browser to evaluate a 16-candidate srcset for tiny
    // images. Most BCL images are 144–400px content thumbs.
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  // Include sweph-wasm files in the Vercel serverless bundle
  outputFileTracingIncludes: {
    '/api/birth-chart': ['./node_modules/sweph-wasm/dist/**/*'],
    // Share-card fonts, read from disk by the Node /api/og routes (lib/share/og-node.tsx).
    '/api/og/*': ['./assets/og/*.ttf'],
  },
  webpack: (config, { isServer }) => {
    config.experiments = { ...config.experiments, asyncWebAssembly: true }
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        dns: false,
        child_process: false,
      }
    }
    return config
  },
  async headers() {
    return [
      // Optimized images are content-hashed by URL query params (?url=&w=&q=)
      // — safe to mark immutable so browsers stop revalidating. Default
      // Next.js header is must-revalidate, which made every cold-cache
      // visitor pay a round-trip per image. With ~24 thumbs on the celeb
      // hub, that was a real LCP drag.
      {
        source: '/_next/image',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      // The icon file and the tab icons: a day, so turning a page or a lesson screen doesn't ask for them again
      // (they counted toward the 50 in 10 seconds traffic limit). Raise ?v= in components/Icon.tsx when icons change.
      ...['/icons.svg', '/brand/:file(favicon\\.svg|favicon\\.ico|icon-192\\.png|logo\\.svg)'].map(source => ({ source, headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] })),
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: csp("'self'") },
        ],
      },
      // Only the embeddable widget may be framed by other sites (the
      // YouTube/Spotify pattern). Everything else, login and account pages
      // included, is same-origin only. Later rules override earlier ones for
      // the same header key, so this replaces the CSP above on /embed/*.
      {
        source: '/embed/:path+',
        headers: [{ key: 'Content-Security-Policy', value: csp("'self' https:") }],
      },
      // Legacy browsers ignore frame-ancestors; X-Frame-Options covers them.
      // Excluded from /embed/ so it can't block the widget anywhere.
      {
        source: '/:path((?!embed/).*)',
        headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }],
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/sitemap-celebs/:n.xml',
        destination: '/api/sitemap-celebs/:n',
      },
    ]
  },
  async redirects() {
    return [
      // Sign pair pages exist only in zodiac order (leo-and-scorpio). People
      // search and link both ways, so the reversed order redirects instead of 404.
      ...COMPAT_SIGNS.flatMap((a, i) => COMPAT_SIGNS.slice(i + 1).map(b => ({
        source: `/compatibility/${b}-and-${a}`, destination: `/compatibility/${a}-and-${b}`, permanent: true,
      }))),
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.birthchartlibrary.com' }],
        destination: 'https://birthchartlibrary.com/:path*',
        permanent: true,
      },
      // Crawlers ask for /favicon.ico by default; the brand icons live in /brand.
      { source: '/favicon.ico', destination: '/brand/favicon.ico', permanent: true },
      { source: '/chart', destination: '/birth-chart', permanent: true },
      // 12/8: the separate reading folded into the chart page.
      { source: '/birth-chart/:id/reading', destination: '/birth-chart/:id', permanent: true },
      { source: '/library', destination: '/astrology-interpretations', permanent: true },
      // Addresses above real pages that had no page of their own (owner 12/31). Temporary, so a real page can take one later.
      { source: '/learn', destination: '/start', permanent: false },
      { source: '/interpretations', destination: '/astrology-interpretations', permanent: false },
      { source: '/synastry', destination: '/calculators/synastry', permanent: false },
      { source: '/celebrity-birth-charts/compare', destination: '/love/celebrity-couples', permanent: false },
      // Old-layout dated pages folded into the sky now page and born today (12/7, docs/site/5-review-log.md).
      { source: '/daily/:date', destination: '/sky', permanent: true },
      { source: '/this-week', destination: '/sky', permanent: true },
      { source: '/this-week/:date', destination: '/sky', permanent: true },
      { source: '/celebrity-spotlight/:date', destination: '/born-today', permanent: true },
      // Per-planet interpretation lists repeated the planet pages' sign and house lists (review 12/7, docs/site/5-review-log.md).
      { source: '/astrology-interpretations/north-node', destination: '/astrology-planets/north_node#signs', permanent: true },
      // One address for the North Node page (12/12): the dashed form served a duplicate with its own canonical; celeb cards linked to it.
      { source: '/astrology-planets/north-node', destination: '/astrology-planets/north_node', permanent: true },
      { source: '/astrology-interpretations/:planet(sun|moon|mercury|venus|mars|jupiter|saturn|uranus|neptune|pluto|chiron)', destination: '/astrology-planets/:planet#signs', permanent: true },
      // /astrologers-corner discontinued 2026-05-21 (no further monthly posts planned).
      // DB tables (guest_readings, astrologers) kept; only the route is gone. Reversible.
      { source: '/astrologers-corner', destination: '/blog', permanent: true },
      { source: '/astrologers-corner/:path*', destination: '/blog', permanent: true },
      // Sun-sign horoscopes retired 2026-11-20 (12 near-identical pages). Signed in
      // readers get their own transits; guests land on the sign pages.
      { source: '/horoscope/:sign', destination: '/zodiac-signs/:sign', permanent: true },
      // Daily horoscope TABLED 12/8 (owner: until a better version). Temporary redirects so it can come
      // back; the page code stays in pages/daily-horoscope.tsx.
      { source: '/daily-horoscope', destination: '/sky', permanent: false },
      { source: '/horoscope', destination: '/zodiac-signs', permanent: false },
      // Love hub + sign-in-love templates folded into compatibility.
      { source: '/love', destination: '/compatibility', permanent: true },
      ...Object.entries(RETIRED_LOVE).map(([slug, destination]) => ({ source: `/love/${slug}`, destination, permanent: false })),
      { source: '/love/:sign(aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces)-in-love', destination: '/compatibility/:sign', permanent: true },
      // Blog posts folded into the page that owns their topic (12/6, lib/blog-moved.ts).
      ...Object.entries(BLOG_MOVED).map(([slug, destination]) => ({ source: `/blog/${slug}`, destination, permanent: true })),
      // The 12 short "Year of the X" posts repeated the Chinese zodiac animal pages.
      { source: '/blog/year-of-the-:animal(rat|ox|tiger|rabbit|dragon|snake|horse|goat|monkey|rooster|dog|pig)-traits-and-meaning', destination: '/chinese-zodiac/:animal', permanent: true },
      // AdSense + general convention: /privacy and /terms are the canonical legal-page URLs.
      // Renamed from /privacy-policy and /terms-of-service on 2026-05-17. Keep old paths as 308 for any inbound links.
      { source: '/privacy-policy', destination: '/privacy', permanent: true },
      { source: '/terms-of-service', destination: '/terms', permanent: true },
      { source: '/celebrity', destination: '/celebrity-birth-charts', permanent: true },
      { source: '/celebrity/:slug', destination: '/celebrity-birth-charts/:slug', permanent: true },
      { source: '/astrology-planets/:planet/:house', destination: '/astrology-planets/:planet', permanent: true },
      { source: '/zodiac-signs/:sign/compatibility/:other', destination: '/zodiac-signs/:sign', permanent: true },
      // Deleted duplicate celebrity slugs → canonical slugs
      { source: '/celebrity-birth-charts/prince-2', destination: '/celebrity-birth-charts/prince', permanent: true },
      { source: '/celebrity-birth-charts/snoop-dogg-2', destination: '/celebrity-birth-charts/snoop-dogg', permanent: true },
      { source: '/celebrity-birth-charts/snoop-dogg-3', destination: '/celebrity-birth-charts/snoop-dogg', permanent: true },
      { source: '/celebrity-birth-charts/lady-gaga-2', destination: '/celebrity-birth-charts/lady-gaga', permanent: true },
      { source: '/celebrity-birth-charts/the-notorious-b-i-g', destination: '/celebrity-birth-charts/notorious-big', permanent: true },
      { source: '/celebrity-birth-charts/the-notorious-big', destination: '/celebrity-birth-charts/notorious-big', permanent: true },
      { source: '/celebrity-birth-charts/pedro-pascal-2', destination: '/celebrity-birth-charts/pedro-pascal', permanent: true },
      { source: '/celebrity-birth-charts/oprah-winfrey-business', destination: '/celebrity-birth-charts/oprah-winfrey', permanent: true },
      { source: '/celebrity-birth-charts/daniel-caesar-2', destination: '/celebrity-birth-charts/daniel-caesar', permanent: true },
      { source: '/celebrity-birth-charts/coi-leray-2', destination: '/celebrity-birth-charts/coi-leray', permanent: true },
      { source: '/celebrity-birth-charts/athing-mu-2', destination: '/celebrity-birth-charts/athing-mu', permanent: true },
      { source: '/celebrity-birth-charts/bad-bunny-2', destination: '/celebrity-birth-charts/bad-bunny', permanent: true },
      { source: '/celebrity-birth-charts/maitreyi-ramakrishnan-2', destination: '/celebrity-birth-charts/maitreyi-ramakrishnan', permanent: true },
      { source: '/celebrity-birth-charts/neeraj-chopra-2', destination: '/celebrity-birth-charts/neeraj-chopra', permanent: true },
      { source: '/celebrity-birth-charts/nicki-minaj-2', destination: '/celebrity-birth-charts/nicki-minaj', permanent: true },
      { source: '/celebrity-birth-charts/jason-momoa-2', destination: '/celebrity-birth-charts/jason-momoa', permanent: true },
      { source: '/celebrity-birth-charts/jos-mourinho', destination: '/celebrity-birth-charts/jose-mourinho', permanent: true }, // 2026-11-28: duplicate row merged
      { source: '/celebrity-birth-charts/anthony-edwards-nba', destination: '/celebrity-birth-charts/anthony-edwards', permanent: true },
      { source: '/celebrity-birth-charts/el-p-2', destination: '/celebrity-birth-charts/el-p', permanent: true },
      { source: '/celebrity-birth-charts/stephen-curry-2', destination: '/celebrity-birth-charts/stephen-curry', permanent: true },
      { source: '/celebrity-birth-charts/kourtney-kardashian-2', destination: '/celebrity-birth-charts/kourtney-kardashian', permanent: true },
      { source: '/celebrity-birth-charts/natalie-portman-2', destination: '/celebrity-birth-charts/natalie-portman', permanent: true },
      { source: '/celebrity-birth-charts/sam-morril-2', destination: '/celebrity-birth-charts/sam-morril', permanent: true },
      { source: '/celebrity-birth-charts/nas-x', destination: '/celebrity-birth-charts/nas', permanent: true },
      { source: '/celebrity-birth-charts/willow-smith-2', destination: '/celebrity-birth-charts/willow-smith', permanent: true },
      { source: '/celebrity-birth-charts/mindy-kaling-2', destination: '/celebrity-birth-charts/mindy-kaling', permanent: true },
      { source: '/celebrity-birth-charts/mindy-kaling-3', destination: '/celebrity-birth-charts/mindy-kaling', permanent: true },
      { source: '/celebrity-birth-charts/lupita-nyongo-2', destination: '/celebrity-birth-charts/lupita-nyongo', permanent: true },
      { source: '/celebrity-birth-charts/naomi-osaka-2', destination: '/celebrity-birth-charts/naomi-osaka', permanent: true },
      { source: '/celebrity-birth-charts/megan-thee-stallion-2', destination: '/celebrity-birth-charts/megan-thee-stallion', permanent: true },
      { source: '/celebrity-birth-charts/sam-sulek-2', destination: '/celebrity-birth-charts/sam-sulek', permanent: true },
      { source: '/celebrity-birth-charts/oscar-isaac-3', destination: '/celebrity-birth-charts/oscar-isaac', permanent: true },
      { source: '/celebrity-birth-charts/r-kelly-2', destination: '/celebrity-birth-charts/r-kelly', permanent: true },
      { source: '/celebrity-birth-charts/muhammad-ali-2', destination: '/celebrity-birth-charts/muhammad-ali', permanent: true },
      { source: '/celebrity-birth-charts/hasan-minhaj-2', destination: '/celebrity-birth-charts/hasan-minhaj', permanent: true },
      { source: '/celebrity-birth-charts/nathalie-emmanuel-2', destination: '/celebrity-birth-charts/nathalie-emmanuel', permanent: true },
      { source: '/celebrity-birth-charts/saoirse-ronan-2', destination: '/celebrity-birth-charts/saoirse-ronan', permanent: true },
      { source: '/celebrity-birth-charts/ronaldinho-2', destination: '/celebrity-birth-charts/ronaldinho', permanent: true },
      { source: '/celebrity-birth-charts/mac-demarco-2', destination: '/celebrity-birth-charts/mac-demarco', permanent: true },
      { source: '/celebrity-birth-charts/jimin-bts', destination: '/celebrity-birth-charts/jimin', permanent: true },
      { source: '/celebrity-birth-charts/jungkook-bts', destination: '/celebrity-birth-charts/jungkook', permanent: true },
      { source: '/celebrity-birth-charts/jennie-kim-blackpink', destination: '/celebrity-birth-charts/jennie-kim', permanent: true },
      { source: '/celebrity-birth-charts/doja-cat-2', destination: '/celebrity-birth-charts/doja-cat', permanent: true },
      { source: '/celebrity-birth-charts/eliud-kipchoge-2', destination: '/celebrity-birth-charts/eliud-kipchoge', permanent: true },
      { source: '/celebrity-birth-charts/anderson-paak-2', destination: '/celebrity-birth-charts/anderson-paak', permanent: true },
      { source: '/celebrity-birth-charts/anderson-paak-3', destination: '/celebrity-birth-charts/anderson-paak', permanent: true },
      { source: '/celebrity-birth-charts/jorja-smith-2', destination: '/celebrity-birth-charts/jorja-smith', permanent: true },
      { source: '/celebrity-birth-charts/michael-jackson-2', destination: '/celebrity-birth-charts/michael-jackson', permanent: true },
      { source: '/celebrity-birth-charts/mac-miller-2', destination: '/celebrity-birth-charts/mac-miller', permanent: true },
      { source: '/celebrity-birth-charts/kelvin-kiptum-2', destination: '/celebrity-birth-charts/kelvin-kiptum', permanent: true },
      { source: '/celebrity-birth-charts/post-malone-3', destination: '/celebrity-birth-charts/post-malone', permanent: true },
      { source: '/celebrity-birth-charts/serena-williams-2', destination: '/celebrity-birth-charts/serena-williams', permanent: true },
      { source: '/celebrity-birth-charts/nikolaj-coster-waldau-2', destination: '/celebrity-birth-charts/nikolaj-coster-waldau', permanent: true },
      { source: '/celebrity-birth-charts/tinashe-2', destination: '/celebrity-birth-charts/tinashe', permanent: true },
      { source: '/celebrity-birth-charts/caeleb-dressel-2', destination: '/celebrity-birth-charts/caeleb-dressel', permanent: true },
      { source: '/celebrity-birth-charts/tyra-banks-2', destination: '/celebrity-birth-charts/tyra-banks', permanent: true },
      { source: '/celebrity-birth-charts/auston-matthews-2', destination: '/celebrity-birth-charts/auston-matthews', permanent: true },
      { source: '/celebrity-birth-charts/matt-james-bachelor', destination: '/celebrity-birth-charts/matt-james', permanent: true },
      // Cleanup pass 2026-05-16 — duplicate rows merged to canonical slugs
      { source: '/celebrity-birth-charts/beyonce-knowles', destination: '/celebrity-birth-charts/beyonce', permanent: true },
      { source: '/celebrity-birth-charts/pedro-pascal-actor', destination: '/celebrity-birth-charts/pedro-pascal', permanent: true },
      { source: '/celebrity-birth-charts/timothee-chalamet', destination: '/celebrity-birth-charts/timothee-hal-chalamet', permanent: true },
      { source: '/celebrity-birth-charts/zendaya-coleman', destination: '/celebrity-birth-charts/zendaya', permanent: true },
      // Cleanup pass 2026-05-17 — 28-pair audit merged to canonical slugs (see docs/DUPLICATE-SLUG-AUDIT-2026-05-17.md)
      { source: '/celebrity-birth-charts/karina-yu-ji-min', destination: '/celebrity-birth-charts/karina-aespa', permanent: true },
      { source: '/celebrity-birth-charts/aoc', destination: '/celebrity-birth-charts/alexandria-ocasio-cortez', permanent: true },
      { source: '/celebrity-birth-charts/hongjoong-kim', destination: '/celebrity-birth-charts/hongjoong-ateez', permanent: true },
      { source: '/celebrity-birth-charts/banksy-artist', destination: '/celebrity-birth-charts/banksy', permanent: true },
      { source: '/celebrity-birth-charts/courage-jack-dunlop', destination: '/celebrity-birth-charts/courage', permanent: true },
      { source: '/celebrity-birth-charts/dream-minecraft', destination: '/celebrity-birth-charts/dream', permanent: true },
      { source: '/celebrity-birth-charts/heeseung-lee', destination: '/celebrity-birth-charts/heeseung-enhypen', permanent: true },
      { source: '/celebrity-birth-charts/george-russell-f1', destination: '/celebrity-birth-charts/george-russell', permanent: true },
      { source: '/celebrity-birth-charts/her-gabriella-wilson', destination: '/celebrity-birth-charts/her', permanent: true },
      { source: '/celebrity-birth-charts/iman-abdulmajid', destination: '/celebrity-birth-charts/iman', permanent: true },
      { source: '/celebrity-birth-charts/jack-hughes-nhl', destination: '/celebrity-birth-charts/jack-hughes', permanent: true },
      { source: '/celebrity-birth-charts/jane-fonda-fitness', destination: '/celebrity-birth-charts/jane-fonda', permanent: true },
      { source: '/celebrity-birth-charts/jisoo-blackpink', destination: '/celebrity-birth-charts/jisoo', permanent: true },
      { source: '/celebrity-birth-charts/jon-jones-ufc', destination: '/celebrity-birth-charts/jon-jones', permanent: true },
      { source: '/celebrity-birth-charts/kazuha-nakamura', destination: '/celebrity-birth-charts/kazuha-le-sserafim', permanent: true },
      { source: '/celebrity-birth-charts/marta-vieira', destination: '/celebrity-birth-charts/marta', permanent: true },
      { source: '/celebrity-birth-charts/matt-walsh-commentator', destination: '/celebrity-birth-charts/matt-walsh', permanent: true },
      { source: '/celebrity-birth-charts/pedri-gonzalez', destination: '/celebrity-birth-charts/pedri', permanent: true },
      { source: '/celebrity-birth-charts/raye-singer', destination: '/celebrity-birth-charts/raye', permanent: true },
      { source: '/celebrity-birth-charts/rfk-jr', destination: '/celebrity-birth-charts/robert-f-kennedy-jr', permanent: true },
      { source: '/celebrity-birth-charts/robert-smith-cure', destination: '/celebrity-birth-charts/robert-smith', permanent: true },
      { source: '/celebrity-birth-charts/salman-khan-actor', destination: '/celebrity-birth-charts/salman-khan', permanent: true },
      { source: '/celebrity-birth-charts/steve-mcqueen-actor', destination: '/celebrity-birth-charts/steve-mcqueen', permanent: true },
      { source: '/celebrity-birth-charts/felix-lee-yongbok', destination: '/celebrity-birth-charts/felix-stray-kids', permanent: true },
      { source: '/celebrity-birth-charts/tim-sweeney-epic', destination: '/celebrity-birth-charts/tim-sweeney', permanent: true },
      { source: '/celebrity-birth-charts/tboz-tionne-watkins', destination: '/celebrity-birth-charts/tlc-t-boz', permanent: true },
      { source: '/celebrity-birth-charts/tyla-seethal', destination: '/celebrity-birth-charts/tyla', permanent: true },
      { source: '/celebrity-birth-charts/v-kim-taehyung', destination: '/celebrity-birth-charts/v-bts', permanent: true },
      // GSC 404 drilldown 2026-05-21 — 4 slugs Google had crawled but had no canonical-target redirect.
      // DB canonicals confirmed via celebrities table.
      { source: '/celebrity-birth-charts/future-rapper', destination: '/celebrity-birth-charts/future', permanent: true },
      { source: '/celebrity-birth-charts/couragejd', destination: '/celebrity-birth-charts/courage', permanent: true },
      { source: '/celebrity-birth-charts/grigori-rasputin', destination: '/celebrity-birth-charts/rasputin', permanent: true },
      { source: '/celebrity-birth-charts/mkgee', destination: '/celebrity-birth-charts/mk-gee', permanent: true },
      // GSC 404 + Tier 1 dedup audit 2026-05-25 — 93 slug pairs merged in DB.
      // Each orphan slug 308s to its canonical. See scripts/tier1-merge.sql.
      { source: '/celebrity-birth-charts/john-d-sr-rockefeller', destination: '/celebrity-birth-charts/john-d-rockefeller', permanent: true },
      { source: '/celebrity-birth-charts/oliver-wendell-jr-holmes', destination: '/celebrity-birth-charts/oliver-wendell-holmes-jr', permanent: true },
      { source: '/celebrity-birth-charts/marie-sklodowska-curie', destination: '/celebrity-birth-charts/marie-curie', permanent: true },
      { source: '/celebrity-birth-charts/emperor-of-japan-hirohito', destination: '/celebrity-birth-charts/emperor-hirohito', permanent: true },
      { source: '/celebrity-birth-charts/emilio-carranzo', destination: '/celebrity-birth-charts/emilio-carranza', permanent: true },
      { source: '/celebrity-birth-charts/donald-bradman', destination: '/celebrity-birth-charts/don-bradman', permanent: true },
      { source: '/celebrity-birth-charts/mark-o-hatfield', destination: '/celebrity-birth-charts/mark-hatfield', permanent: true },
      { source: '/celebrity-birth-charts/queen-of-the-united-kingdom-elizabeth-ii', destination: '/celebrity-birth-charts/queen-elizabeth-ii', permanent: true },
      { source: '/celebrity-birth-charts/gabriel-garca-mrquez', destination: '/celebrity-birth-charts/gabriel-garcia-marquez', permanent: true },
      { source: '/celebrity-birth-charts/martin-luther-king', destination: '/celebrity-birth-charts/martin-luther-king-jr', permanent: true },
      { source: '/celebrity-birth-charts/richard-george-eberling', destination: '/celebrity-birth-charts/richard-eberling', permanent: true },
      { source: '/celebrity-birth-charts/harrison-h-schmitt', destination: '/celebrity-birth-charts/harrison-schmitt', permanent: true },
      { source: '/celebrity-birth-charts/jean-marie-gustave-le-clzio', destination: '/celebrity-birth-charts/jean-marie-le-clzio', permanent: true },
      { source: '/celebrity-birth-charts/wolfgang-baur', destination: '/celebrity-birth-charts/wolfgang-bauer', permanent: true },
      { source: '/celebrity-birth-charts/joseph-e-stiglitz', destination: '/celebrity-birth-charts/joseph-stiglitz', permanent: true },
      { source: '/celebrity-birth-charts/alan-stivel', destination: '/celebrity-birth-charts/alan-stivell', permanent: true },
      { source: '/celebrity-birth-charts/danny-de-vito', destination: '/celebrity-birth-charts/danny-devito', permanent: true },
      { source: '/celebrity-birth-charts/marina-abramovi', destination: '/celebrity-birth-charts/marina-abramovic', permanent: true },
      { source: '/celebrity-birth-charts/diane-von-frstenberg', destination: '/celebrity-birth-charts/diane-von-furstenberg', permanent: true },
      { source: '/celebrity-birth-charts/octavia-e-butler', destination: '/celebrity-birth-charts/octavia-butler', permanent: true },
      { source: '/celebrity-birth-charts/george-r-r-martin', destination: '/celebrity-birth-charts/george-rr-martin', permanent: true },
      { source: '/celebrity-birth-charts/bruce-f-hamerslough', destination: '/celebrity-birth-charts/bruce-hammerslough', permanent: true },
      { source: '/celebrity-birth-charts/king-of-the-united-kingdom-charles-iii', destination: '/celebrity-birth-charts/king-charles-iii', permanent: true },
      { source: '/celebrity-birth-charts/gus-jr-van-sant', destination: '/celebrity-birth-charts/gus-van-sant', permanent: true },
      { source: '/celebrity-birth-charts/patrick-montel', destination: '/celebrity-birth-charts/patrick-bintz', permanent: true },
      { source: '/celebrity-birth-charts/ronnie-gene-dunn', destination: '/celebrity-birth-charts/ronnie-dunn', permanent: true },
      { source: '/celebrity-birth-charts/jostein-sther', destination: '/celebrity-birth-charts/jostein-saether', permanent: true },
      { source: '/celebrity-birth-charts/emperor-of-japan-naruhito', destination: '/celebrity-birth-charts/emperor-naruhito', permanent: true },
      { source: '/celebrity-birth-charts/princess-of-wales-diana', destination: '/celebrity-birth-charts/princess-diana', permanent: true },
      { source: '/celebrity-birth-charts/alejandro-gonzlez-irritu', destination: '/celebrity-birth-charts/alejandro-g-irritu', permanent: true },
      { source: '/celebrity-birth-charts/richard-durn', destination: '/celebrity-birth-charts/richard-dunn', permanent: true },
      { source: '/celebrity-birth-charts/julie-chen-moonves', destination: '/celebrity-birth-charts/julie-chen', permanent: true },
      { source: '/celebrity-birth-charts/isabelle-demarest', destination: '/celebrity-birth-charts/isabelle-hayat', permanent: true },
      { source: '/celebrity-birth-charts/dwayne-the-rock-johnson', destination: '/celebrity-birth-charts/dwayne-johnson', permanent: true },
      { source: '/celebrity-birth-charts/freddie-prinze-jr', destination: '/celebrity-birth-charts/freddie-jr-prinze', permanent: true },
      { source: '/celebrity-birth-charts/rashida-tlaib-al-harbi', destination: '/celebrity-birth-charts/rashida-tlaib', permanent: true },
      { source: '/celebrity-birth-charts/floyd-mayweather-jr', destination: '/celebrity-birth-charts/floyd-mayweather', permanent: true },
      { source: '/celebrity-birth-charts/daniel-brhl', destination: '/celebrity-birth-charts/daniel-bruhl', permanent: true },
      { source: '/celebrity-birth-charts/gael-garca-bernal', destination: '/celebrity-birth-charts/gael-garcia-bernal', permanent: true },
      { source: '/celebrity-birth-charts/justin-vernon', destination: '/celebrity-birth-charts/bon-iver', permanent: true },
      { source: '/celebrity-birth-charts/catherine-princess-of-wales', destination: '/celebrity-birth-charts/catherine-middleton', permanent: true },
      { source: '/celebrity-birth-charts/sarah-huckabee-sanders', destination: '/celebrity-birth-charts/sarah-sanders', permanent: true },
      { source: '/celebrity-birth-charts/st-vincent-annie-clark', destination: '/celebrity-birth-charts/st-vincent', permanent: true },
      { source: '/celebrity-birth-charts/lebron-james-king', destination: '/celebrity-birth-charts/lebron-james', permanent: true },
      { source: '/celebrity-birth-charts/cristiano-ronaldo-santos', destination: '/celebrity-birth-charts/cristiano-ronaldo', permanent: true },
      { source: '/celebrity-birth-charts/luka-modri', destination: '/celebrity-birth-charts/luka-modric', permanent: true },
      { source: '/celebrity-birth-charts/solange-knowles', destination: '/celebrity-birth-charts/solange', permanent: true },
      { source: '/celebrity-birth-charts/jenna-marbles', destination: '/celebrity-birth-charts/jenna-mourey', permanent: true },
      { source: '/celebrity-birth-charts/drake-aubrey-graham', destination: '/celebrity-birth-charts/drake', permanent: true },
      // Same-person duplicates found 2026-10-15 (all three Charles pages and both
      // Curry pages were in the featured sitemap). Rows are kept because compare/
      // love pages look them up by slug — see MERGED_CELEB_SLUGS in lib/celebrities.ts.
      { source: '/celebrity-birth-charts/charles-iii', destination: '/celebrity-birth-charts/king-charles-iii', permanent: true },
      { source: '/celebrity-birth-charts/prince-charles', destination: '/celebrity-birth-charts/king-charles-iii', permanent: true },
      { source: '/celebrity-birth-charts/compare/princess-diana-vs-prince-charles', destination: '/celebrity-birth-charts/compare/princess-diana-vs-king-charles-iii', permanent: true },
      { source: '/celebrity-birth-charts/steph-curry', destination: '/celebrity-birth-charts/stephen-curry', permanent: true },
      // Same-person duplicate rows deleted 12/12 (owner OK; backup in _private/bcl-check). Dressel lands on a
      // 404 until his bio is written; the redirect is still the right address.
      { source: '/celebrity-birth-charts/caleb-dressel', destination: '/celebrity-birth-charts/caeleb-dressel', permanent: true },
      { source: '/celebrity-birth-charts/dressel-caeleb', destination: '/celebrity-birth-charts/caeleb-dressel', permanent: true },
      { source: '/celebrity-birth-charts/hyunjin-stray-kids', destination: '/celebrity-birth-charts/hyunjin-hwang', permanent: true },
      { source: '/celebrity-birth-charts/matthew-patrick', destination: '/celebrity-birth-charts/matpat', permanent: true },
      { source: '/celebrity-birth-charts/lionel-messi-leo', destination: '/celebrity-birth-charts/lionel-messi', permanent: true },
      { source: '/celebrity-birth-charts/rihanna-fenty', destination: '/celebrity-birth-charts/rihanna', permanent: true },
      { source: '/celebrity-birth-charts/glen-powell-actor', destination: '/celebrity-birth-charts/glen-powell', permanent: true },
      { source: '/celebrity-birth-charts/valentin-montand', destination: '/celebrity-birth-charts/valentin-livi', permanent: true },
      { source: '/celebrity-birth-charts/mark-fischbach', destination: '/celebrity-birth-charts/markiplier', permanent: true },
      { source: '/celebrity-birth-charts/cl-lee-chae-rin', destination: '/celebrity-birth-charts/cl-lee-chaerin', permanent: true },
      { source: '/celebrity-birth-charts/ngolo-kant', destination: '/celebrity-birth-charts/ngolo-kante', permanent: true },
      { source: '/celebrity-birth-charts/irene-bae-joo-hyun', destination: '/celebrity-birth-charts/irene-red-velvet', permanent: true },
      { source: '/celebrity-birth-charts/ninja-tyler-blevins', destination: '/celebrity-birth-charts/ninja', permanent: true },
      { source: '/celebrity-birth-charts/hasanabi-hasan-piker', destination: '/celebrity-birth-charts/hasanabi', permanent: true },
      { source: '/celebrity-birth-charts/neymar-jr', destination: '/celebrity-birth-charts/neymar', permanent: true },
      { source: '/celebrity-birth-charts/baekhyun-byun', destination: '/celebrity-birth-charts/baekhyun-exo', permanent: true },
      { source: '/celebrity-birth-charts/barry-keoghan-actor', destination: '/celebrity-birth-charts/barry-keoghan', permanent: true },
      { source: '/celebrity-birth-charts/alia-shelesh', destination: '/celebrity-birth-charts/sssniperwolf', permanent: true },
      { source: '/celebrity-birth-charts/odell-jr-beckham', destination: '/celebrity-birth-charts/odell-beckham-jr', permanent: true },
      { source: '/celebrity-birth-charts/jin-kim-seokjin', destination: '/celebrity-birth-charts/jin-bts', permanent: true },
      { source: '/celebrity-birth-charts/suga-min-yoongi', destination: '/celebrity-birth-charts/suga-bts', permanent: true },
      { source: '/celebrity-birth-charts/iu-lee-ji-eun', destination: '/celebrity-birth-charts/iu-singer', permanent: true },
      { source: '/celebrity-birth-charts/ariana-grande-butera', destination: '/celebrity-birth-charts/ariana-grande', permanent: true },
      { source: '/celebrity-birth-charts/j-hope-jung-hoseok', destination: '/celebrity-birth-charts/j-hope-bts', permanent: true },
      { source: '/celebrity-birth-charts/wendy-son-seungwan', destination: '/celebrity-birth-charts/wendy-red-velvet', permanent: true },
      { source: '/celebrity-birth-charts/rm-kim-namjoon', destination: '/celebrity-birth-charts/rm-bts', permanent: true },
      { source: '/celebrity-birth-charts/elijah-kelley', destination: '/celebrity-birth-charts/elijah-judd', permanent: true },
      { source: '/celebrity-birth-charts/ludwig-ahgren', destination: '/celebrity-birth-charts/ludwig', permanent: true },
      { source: '/celebrity-birth-charts/nayeon-twice', destination: '/celebrity-birth-charts/nayeon-im', permanent: true },
      { source: '/celebrity-birth-charts/jimin-park-jimin', destination: '/celebrity-birth-charts/jimin', permanent: true },
      { source: '/celebrity-birth-charts/xqc-felix-lengyel', destination: '/celebrity-birth-charts/xqc', permanent: true },
      { source: '/celebrity-birth-charts/pokimane-imane-anys', destination: '/celebrity-birth-charts/pokimane', permanent: true },
      { source: '/celebrity-birth-charts/tom-holland-actor', destination: '/celebrity-birth-charts/tom-holland', permanent: true },
      { source: '/celebrity-birth-charts/wonwoo-jeon-wonwoo', destination: '/celebrity-birth-charts/wonwoo-seventeen', permanent: true },
      { source: '/celebrity-birth-charts/michael-gordon-mkgee', destination: '/celebrity-birth-charts/mk-gee', permanent: true },
      { source: '/celebrity-birth-charts/jaehyun-jung-jaehyun', destination: '/celebrity-birth-charts/jaehyun-nct', permanent: true },
      { source: '/celebrity-birth-charts/mingyu-kim-mingyu', destination: '/celebrity-birth-charts/mingyu-seventeen', permanent: true },
      { source: '/celebrity-birth-charts/jungkook-jeon-jungkook', destination: '/celebrity-birth-charts/jungkook', permanent: true },
      { source: '/celebrity-birth-charts/sydney-sweeney-actress', destination: '/celebrity-birth-charts/sydney-sweeney', permanent: true },
      { source: '/celebrity-birth-charts/dave-uk-rapper', destination: '/celebrity-birth-charts/dave-rapper', permanent: true },
      { source: '/celebrity-birth-charts/kylian-mbapp', destination: '/celebrity-birth-charts/kylian-mbappe', permanent: true },
      { source: '/celebrity-birth-charts/dream-clay', destination: '/celebrity-birth-charts/dream', permanent: true },
      { source: '/celebrity-birth-charts/yeji-hwang', destination: '/celebrity-birth-charts/yeji-itzy', permanent: true },
      { source: '/celebrity-birth-charts/quackity-alexis', destination: '/celebrity-birth-charts/quackity', permanent: true },
      { source: '/celebrity-birth-charts/ryujin-shin-ryujin', destination: '/celebrity-birth-charts/ryujin-itzy', permanent: true },
      { source: '/celebrity-birth-charts/jenna-ortega-actress', destination: '/celebrity-birth-charts/jenna-ortega', permanent: true },
      { source: '/celebrity-birth-charts/yuna-shin-yuna', destination: '/celebrity-birth-charts/yuna-itzy', permanent: true },
      // Tier 2 dedup audit 2026-05-25 — 14 additional merges. These were
      // missed by Tier 1 same-city filter (city differed by encoding or
      // neighborhood name). See scripts/tier2-merge.sql.
      { source: '/celebrity-birth-charts/botho-strau', destination: '/celebrity-birth-charts/botho-strauss', permanent: true },
      { source: '/celebrity-birth-charts/daniel-osvaldo-scioli', destination: '/celebrity-birth-charts/daniel-scioli', permanent: true },
      { source: '/celebrity-birth-charts/jon-huntsman', destination: '/celebrity-birth-charts/jon-huntsman-jr', permanent: true },
      { source: '/celebrity-birth-charts/robin-newscaster-roberts', destination: '/celebrity-birth-charts/robin-roberts', permanent: true },
      { source: '/celebrity-birth-charts/nadia-comneci', destination: '/celebrity-birth-charts/nadia-comaneci', permanent: true },
      { source: '/celebrity-birth-charts/robert-jr-downey', destination: '/celebrity-birth-charts/robert-downey-jr', permanent: true },
      { source: '/celebrity-birth-charts/roberto-carlos-da-silva-rocha', destination: '/celebrity-birth-charts/roberto-carlos', permanent: true },
      { source: '/celebrity-birth-charts/aishwarya-rai-bachchan', destination: '/celebrity-birth-charts/aishwarya-rai', permanent: true },
      { source: '/celebrity-birth-charts/dale-jr-earnhardt', destination: '/celebrity-birth-charts/dale-earnhardt-jr', permanent: true },
      { source: '/celebrity-birth-charts/gisele-bndchen', destination: '/celebrity-birth-charts/gisele-bundchen', permanent: true },
      { source: '/celebrity-birth-charts/timothe-chalamet', destination: '/celebrity-birth-charts/timothee-hal-chalamet', permanent: true },
      { source: '/celebrity-birth-charts/joy-park-sooyoung', destination: '/celebrity-birth-charts/joy-red-velvet', permanent: true },
      { source: '/celebrity-birth-charts/lautaro-martnez', destination: '/celebrity-birth-charts/lautaro-martinez', permanent: true },
      { source: '/celebrity-birth-charts/enzo-fernndez', destination: '/celebrity-birth-charts/enzo-fernandez', permanent: true },
      // 2026-11-29 (owner OK): old -N duplicates still in the GSC 404 report whose
      // main page is live. The other 13 in that report point at unwritten pages;
      // add each one's redirect when its bio goes live.
      { source: '/celebrity-birth-charts/margot-robbie-2', destination: '/celebrity-birth-charts/margot-robbie', permanent: true },
      { source: '/celebrity-birth-charts/volodymyr-zelenskyy-3', destination: '/celebrity-birth-charts/volodymyr-zelenskyy', permanent: true },
      { source: '/celebrity-birth-charts/kenan-thompson-2', destination: '/celebrity-birth-charts/kenan-thompson', permanent: true },
      { source: '/celebrity-birth-charts/rosalia-2', destination: '/celebrity-birth-charts/rosalia', permanent: true },
      { source: '/celebrity-birth-charts/hyunjin-stray-kids-2', destination: '/celebrity-birth-charts/hyunjin-hwang', permanent: true },
      // Tier 3 dedup fix 2026-06-01 — 225 redirects from orphan -N suffix
      // slugs (lionel-messi-2, jungkook-2, etc.) that previous dedup sweeps
      // missed. Surfaced by GSC 'Not found (404)' report 2026-06-01.
      // See scripts/tier3-redirects-orphan-suffix.txt for the auditable list.
      { source: '/celebrity-birth-charts/hrithik-roshan-2', destination: '/celebrity-birth-charts/hrithik-roshan', permanent: true },
      { source: '/celebrity-birth-charts/alia-bhatt-2', destination: '/celebrity-birth-charts/alia-bhatt', permanent: true },
      { source: '/celebrity-birth-charts/ksi-2', destination: '/celebrity-birth-charts/ksi', permanent: true },
      { source: '/celebrity-birth-charts/xi-jinping-2', destination: '/celebrity-birth-charts/xi-jinping', permanent: true },
      { source: '/celebrity-birth-charts/randall-park-2', destination: '/celebrity-birth-charts/randall-park', permanent: true },
      { source: '/celebrity-birth-charts/declan-rice-2', destination: '/celebrity-birth-charts/declan-rice', permanent: true },
      { source: '/celebrity-birth-charts/wizkid-2', destination: '/celebrity-birth-charts/wizkid', permanent: true },
      { source: '/celebrity-birth-charts/bear-grylls-2', destination: '/celebrity-birth-charts/bear-grylls', permanent: true },
      { source: '/celebrity-birth-charts/lionel-messi-2', destination: '/celebrity-birth-charts/lionel-messi', permanent: true },
      { source: '/celebrity-birth-charts/megan-rapinoe-2', destination: '/celebrity-birth-charts/megan-rapinoe', permanent: true },
      { source: '/celebrity-birth-charts/kelly-rowland-2', destination: '/celebrity-birth-charts/kelly-rowland', permanent: true },
      { source: '/celebrity-birth-charts/ryan-garcia-2', destination: '/celebrity-birth-charts/ryan-garcia', permanent: true },
      { source: '/celebrity-birth-charts/abby-wambach-2', destination: '/celebrity-birth-charts/abby-wambach', permanent: true },
      { source: '/celebrity-birth-charts/priyanka-chopra-2', destination: '/celebrity-birth-charts/priyanka-chopra', permanent: true },
      { source: '/celebrity-birth-charts/anna-delvey-2', destination: '/celebrity-birth-charts/anna-delvey', permanent: true },
      { source: '/celebrity-birth-charts/idris-elba-2', destination: '/celebrity-birth-charts/idris-elba', permanent: true },
      { source: '/celebrity-birth-charts/cj-stroud-2', destination: '/celebrity-birth-charts/cj-stroud', permanent: true },
      { source: '/celebrity-birth-charts/suga-bts-3', destination: '/celebrity-birth-charts/suga-bts', permanent: true },
      { source: '/celebrity-birth-charts/salvador-dali-2', destination: '/celebrity-birth-charts/salvador-dali', permanent: true },
      { source: '/celebrity-birth-charts/kevin-systrom-2', destination: '/celebrity-birth-charts/kevin-systrom', permanent: true },
      { source: '/celebrity-birth-charts/cardi-b-2', destination: '/celebrity-birth-charts/cardi-b', permanent: true },
      { source: '/celebrity-birth-charts/jungkook-2', destination: '/celebrity-birth-charts/jungkook', permanent: true },
      { source: '/celebrity-birth-charts/jungkook-3', destination: '/celebrity-birth-charts/jungkook', permanent: true },
      { source: '/celebrity-birth-charts/drew-barrymore-2', destination: '/celebrity-birth-charts/drew-barrymore', permanent: true },
      { source: '/celebrity-birth-charts/riz-ahmed-2', destination: '/celebrity-birth-charts/riz-ahmed', permanent: true },
      { source: '/celebrity-birth-charts/mark-cuban-2', destination: '/celebrity-birth-charts/mark-cuban', permanent: true },
      { source: '/celebrity-birth-charts/phoebe-bridgers-2', destination: '/celebrity-birth-charts/phoebe-bridgers', permanent: true },
      { source: '/celebrity-birth-charts/rema-2', destination: '/celebrity-birth-charts/rema', permanent: true },
      { source: '/celebrity-birth-charts/ijustine-2', destination: '/celebrity-birth-charts/ijustine', permanent: true },
      { source: '/celebrity-birth-charts/dolly-parton-3', destination: '/celebrity-birth-charts/dolly-parton', permanent: true },
      { source: '/celebrity-birth-charts/dolly-parton-2', destination: '/celebrity-birth-charts/dolly-parton', permanent: true },
      { source: '/celebrity-birth-charts/teddy-swims-2', destination: '/celebrity-birth-charts/teddy-swims', permanent: true },
      { source: '/celebrity-birth-charts/mingyu-seventeen-2', destination: '/celebrity-birth-charts/mingyu-seventeen', permanent: true },
      { source: '/celebrity-birth-charts/volodymyr-zelenskyy-2', destination: '/celebrity-birth-charts/volodymyr-zelenskyy', permanent: true },
      { source: '/celebrity-birth-charts/tems-2', destination: '/celebrity-birth-charts/tems', permanent: true },
      { source: '/celebrity-birth-charts/valkyrae-2', destination: '/celebrity-birth-charts/valkyrae', permanent: true },
      { source: '/celebrity-birth-charts/gabriel-garcia-marquez-2', destination: '/celebrity-birth-charts/gabriel-garcia-marquez', permanent: true },
      { source: '/celebrity-birth-charts/rose-blackpink-2', destination: '/celebrity-birth-charts/rose-blackpink', permanent: true },
      { source: '/celebrity-birth-charts/adrianne-lenker-3', destination: '/celebrity-birth-charts/adrianne-lenker', permanent: true },
      { source: '/celebrity-birth-charts/jin-bts-2', destination: '/celebrity-birth-charts/jin-bts', permanent: true },
      { source: '/celebrity-birth-charts/bowen-yang-2', destination: '/celebrity-birth-charts/bowen-yang', permanent: true },
      { source: '/celebrity-birth-charts/buzz-aldrin-2', destination: '/celebrity-birth-charts/buzz-aldrin', permanent: true },
      { source: '/celebrity-birth-charts/jaehyun-nct-2', destination: '/celebrity-birth-charts/jaehyun-nct', permanent: true },
      { source: '/celebrity-birth-charts/bang-chan-2', destination: '/celebrity-birth-charts/bang-chan', permanent: true },
      { source: '/celebrity-birth-charts/beyonce-2', destination: '/celebrity-birth-charts/beyonce', permanent: true },
      { source: '/celebrity-birth-charts/mondo-duplantis-2', destination: '/celebrity-birth-charts/mondo-duplantis', permanent: true },
      { source: '/celebrity-birth-charts/puka-nacua-2', destination: '/celebrity-birth-charts/puka-nacua', permanent: true },
      { source: '/celebrity-birth-charts/bong-joon-ho-2', destination: '/celebrity-birth-charts/bong-joon-ho', permanent: true },
      { source: '/celebrity-birth-charts/gal-gadot-2', destination: '/celebrity-birth-charts/gal-gadot', permanent: true },
      { source: '/celebrity-birth-charts/winter-aespa-2', destination: '/celebrity-birth-charts/winter-aespa', permanent: true },
      { source: '/celebrity-birth-charts/winter-aespa-3', destination: '/celebrity-birth-charts/winter-aespa', permanent: true },
      { source: '/celebrity-birth-charts/kevin-hart-2', destination: '/celebrity-birth-charts/kevin-hart', permanent: true },
      { source: '/celebrity-birth-charts/bon-iver-2', destination: '/celebrity-birth-charts/bon-iver', permanent: true },
      { source: '/celebrity-birth-charts/felix-stray-kids-2', destination: '/celebrity-birth-charts/felix-stray-kids', permanent: true },
      { source: '/celebrity-birth-charts/david-attenborough-2', destination: '/celebrity-birth-charts/david-attenborough', permanent: true },
      { source: '/celebrity-birth-charts/david-attenborough-3', destination: '/celebrity-birth-charts/david-attenborough', permanent: true },
      { source: '/celebrity-birth-charts/yujin-ive-2', destination: '/celebrity-birth-charts/yujin-ive', permanent: true },
      { source: '/celebrity-birth-charts/karina-aespa-2', destination: '/celebrity-birth-charts/karina-aespa', permanent: true },
      { source: '/celebrity-birth-charts/naoya-inoue-2', destination: '/celebrity-birth-charts/naoya-inoue', permanent: true },
      { source: '/celebrity-birth-charts/renee-rapp-2', destination: '/celebrity-birth-charts/renee-rapp', permanent: true },
      { source: '/celebrity-birth-charts/dennis-rader-2', destination: '/celebrity-birth-charts/dennis-rader', permanent: true },
      { source: '/celebrity-birth-charts/taeyong-nct-2', destination: '/celebrity-birth-charts/taeyong-nct', permanent: true },
      { source: '/celebrity-birth-charts/jamarr-chase-2', destination: '/celebrity-birth-charts/jamarr-chase', permanent: true },
      { source: '/celebrity-birth-charts/jungwon-enhypen-2', destination: '/celebrity-birth-charts/jungwon-enhypen', permanent: true },
      { source: '/celebrity-birth-charts/greta-gerwig-2', destination: '/celebrity-birth-charts/greta-gerwig', permanent: true },
      { source: '/celebrity-birth-charts/rupaul-2', destination: '/celebrity-birth-charts/rupaul', permanent: true },
      { source: '/celebrity-birth-charts/trixie-mattel-2', destination: '/celebrity-birth-charts/trixie-mattel', permanent: true },
      { source: '/celebrity-birth-charts/soccer-mommy-2', destination: '/celebrity-birth-charts/soccer-mommy', permanent: true },
      { source: '/celebrity-birth-charts/jayden-daniels-2', destination: '/celebrity-birth-charts/jayden-daniels', permanent: true },
      { source: '/celebrity-birth-charts/john-legend-2', destination: '/celebrity-birth-charts/john-legend', permanent: true },
      { source: '/celebrity-birth-charts/halle-berry-2', destination: '/celebrity-birth-charts/halle-berry', permanent: true },
      { source: '/celebrity-birth-charts/hoyeon-jung-2', destination: '/celebrity-birth-charts/hoyeon-jung', permanent: true },
      { source: '/celebrity-birth-charts/sarah-koenig-2', destination: '/celebrity-birth-charts/sarah-koenig', permanent: true },
      { source: '/celebrity-birth-charts/heeseung-enhypen-2', destination: '/celebrity-birth-charts/heeseung-enhypen', permanent: true },
      { source: '/celebrity-birth-charts/jim-brown-2', destination: '/celebrity-birth-charts/jim-brown', permanent: true },
      { source: '/celebrity-birth-charts/st-vincent-2', destination: '/celebrity-birth-charts/st-vincent', permanent: true },
      { source: '/celebrity-birth-charts/marie-curie-2', destination: '/celebrity-birth-charts/marie-curie', permanent: true },
      { source: '/celebrity-birth-charts/rachael-ray-2', destination: '/celebrity-birth-charts/rachael-ray', permanent: true },
      { source: '/celebrity-birth-charts/cate-blanchett-2', destination: '/celebrity-birth-charts/cate-blanchett', permanent: true },
      { source: '/celebrity-birth-charts/hasanabi-2', destination: '/celebrity-birth-charts/hasanabi', permanent: true },
      { source: '/celebrity-birth-charts/rachel-zegler-2', destination: '/celebrity-birth-charts/rachel-zegler', permanent: true },
      { source: '/celebrity-birth-charts/michelle-zauner-2', destination: '/celebrity-birth-charts/michelle-zauner', permanent: true },
      { source: '/celebrity-birth-charts/martha-stewart-2', destination: '/celebrity-birth-charts/martha-stewart', permanent: true },
      { source: '/celebrity-birth-charts/justin-bonomo-2', destination: '/celebrity-birth-charts/justin-bonomo', permanent: true },
      { source: '/celebrity-birth-charts/nikola-vucevic-2', destination: '/celebrity-birth-charts/nikola-vucevic', permanent: true },
      { source: '/celebrity-birth-charts/samuel-etoo-2', destination: '/celebrity-birth-charts/samuel-etoo', permanent: true },
      { source: '/celebrity-birth-charts/childish-gambino-2', destination: '/celebrity-birth-charts/childish-gambino', permanent: true },
      { source: '/celebrity-birth-charts/david-berkowitz-2', destination: '/celebrity-birth-charts/david-berkowitz', permanent: true },
      { source: '/celebrity-birth-charts/wonyoung-ive-2', destination: '/celebrity-birth-charts/wonyoung-ive', permanent: true },
      { source: '/celebrity-birth-charts/penelope-cruz-2', destination: '/celebrity-birth-charts/penelope-cruz', permanent: true },
      { source: '/celebrity-birth-charts/vinicius-jr-2', destination: '/celebrity-birth-charts/vinicius-jr', permanent: true },
      { source: '/celebrity-birth-charts/vsauce-2', destination: '/celebrity-birth-charts/vsauce', permanent: true },
      { source: '/celebrity-birth-charts/lee-min-ho-2', destination: '/celebrity-birth-charts/lee-min-ho', permanent: true },
      { source: '/celebrity-birth-charts/reed-hastings-2', destination: '/celebrity-birth-charts/reed-hastings', permanent: true },
      { source: '/celebrity-birth-charts/yuval-noah-harari-2', destination: '/celebrity-birth-charts/yuval-noah-harari', permanent: true },
      { source: '/celebrity-birth-charts/hongjoong-ateez-2', destination: '/celebrity-birth-charts/hongjoong-ateez', permanent: true },
      { source: '/celebrity-birth-charts/barry-keoghan-2', destination: '/celebrity-birth-charts/barry-keoghan', permanent: true },
      { source: '/celebrity-birth-charts/chris-hadfield-2', destination: '/celebrity-birth-charts/chris-hadfield', permanent: true },
      { source: '/celebrity-birth-charts/samuel-l-jackson-2', destination: '/celebrity-birth-charts/samuel-l-jackson', permanent: true },
      { source: '/celebrity-birth-charts/samuel-l-jackson-3', destination: '/celebrity-birth-charts/samuel-l-jackson', permanent: true },
      { source: '/celebrity-birth-charts/elon-musk-2', destination: '/celebrity-birth-charts/elon-musk', permanent: true },
      { source: '/celebrity-birth-charts/j-hope-bts-2', destination: '/celebrity-birth-charts/j-hope-bts', permanent: true },
      { source: '/celebrity-birth-charts/ariana-grande-2', destination: '/celebrity-birth-charts/ariana-grande', permanent: true },
      { source: '/celebrity-birth-charts/pele-2', destination: '/celebrity-birth-charts/pele', permanent: true },
      { source: '/celebrity-birth-charts/fred-again-2', destination: '/celebrity-birth-charts/fred-again', permanent: true },
      { source: '/celebrity-birth-charts/zheng-qinwen-2', destination: '/celebrity-birth-charts/zheng-qinwen', permanent: true },
      { source: '/celebrity-birth-charts/weyes-blood-2', destination: '/celebrity-birth-charts/weyes-blood', permanent: true },
      { source: '/celebrity-birth-charts/martin-odegaard-2', destination: '/celebrity-birth-charts/martin-odegaard', permanent: true },
      { source: '/celebrity-birth-charts/florence-pugh-2', destination: '/celebrity-birth-charts/florence-pugh', permanent: true },
      { source: '/celebrity-birth-charts/steve-irwin-2', destination: '/celebrity-birth-charts/steve-irwin', permanent: true },
      { source: '/celebrity-birth-charts/matt-damon-2', destination: '/celebrity-birth-charts/matt-damon', permanent: true },
      { source: '/celebrity-birth-charts/sheryl-crow-2', destination: '/celebrity-birth-charts/sheryl-crow', permanent: true },
      { source: '/celebrity-birth-charts/whitney-houston-2', destination: '/celebrity-birth-charts/whitney-houston', permanent: true },
      { source: '/celebrity-birth-charts/jason-sudeikis-2', destination: '/celebrity-birth-charts/jason-sudeikis', permanent: true },
      { source: '/celebrity-birth-charts/jordan-peele-2', destination: '/celebrity-birth-charts/jordan-peele', permanent: true },
      { source: '/celebrity-birth-charts/gordon-ramsay-2', destination: '/celebrity-birth-charts/gordon-ramsay', permanent: true },
      { source: '/celebrity-birth-charts/jimin-2', destination: '/celebrity-birth-charts/jimin', permanent: true },
      { source: '/celebrity-birth-charts/jimin-3', destination: '/celebrity-birth-charts/jimin', permanent: true },
      { source: '/celebrity-birth-charts/rm-bts-3', destination: '/celebrity-birth-charts/rm-bts', permanent: true },
      { source: '/celebrity-birth-charts/jason-alexander-2', destination: '/celebrity-birth-charts/jason-alexander', permanent: true },
      { source: '/celebrity-birth-charts/kurt-cobain-3', destination: '/celebrity-birth-charts/kurt-cobain', permanent: true },
      { source: '/celebrity-birth-charts/frida-kahlo-2', destination: '/celebrity-birth-charts/frida-kahlo', permanent: true },
      { source: '/celebrity-birth-charts/lisa-blackpink-2', destination: '/celebrity-birth-charts/lisa-blackpink', permanent: true },
      { source: '/celebrity-birth-charts/ninja-2', destination: '/celebrity-birth-charts/ninja', permanent: true },
      { source: '/celebrity-birth-charts/markiplier-2', destination: '/celebrity-birth-charts/markiplier', permanent: true },
      { source: '/celebrity-birth-charts/v-bts-2', destination: '/celebrity-birth-charts/v-bts', permanent: true },
      { source: '/celebrity-birth-charts/v-bts-3', destination: '/celebrity-birth-charts/v-bts', permanent: true },
      { source: '/celebrity-birth-charts/jane-fonda-2', destination: '/celebrity-birth-charts/jane-fonda', permanent: true },
      { source: '/celebrity-birth-charts/oscar-isaac-2', destination: '/celebrity-birth-charts/oscar-isaac', permanent: true },
      { source: '/celebrity-birth-charts/khloe-kardashian-2', destination: '/celebrity-birth-charts/khloe-kardashian', permanent: true },
      { source: '/celebrity-birth-charts/tiger-woods-2', destination: '/celebrity-birth-charts/tiger-woods', permanent: true },
      { source: '/celebrity-birth-charts/busta-rhymes-2', destination: '/celebrity-birth-charts/busta-rhymes', permanent: true },
      { source: '/celebrity-birth-charts/lazarbeam-2', destination: '/celebrity-birth-charts/lazarbeam', permanent: true },
      { source: '/celebrity-birth-charts/veritasium-2', destination: '/celebrity-birth-charts/veritasium', permanent: true },
      { source: '/celebrity-birth-charts/terence-crawford-2', destination: '/celebrity-birth-charts/terence-crawford', permanent: true },
      { source: '/celebrity-birth-charts/simone-biles-2', destination: '/celebrity-birth-charts/simone-biles', permanent: true },
      { source: '/celebrity-birth-charts/ranveer-singh-2', destination: '/celebrity-birth-charts/ranveer-singh', permanent: true },
      { source: '/celebrity-birth-charts/aitana-bonmati-2', destination: '/celebrity-birth-charts/aitana-bonmati', permanent: true },
      { source: '/celebrity-birth-charts/yeji-itzy-2', destination: '/celebrity-birth-charts/yeji-itzy', permanent: true },
      { source: '/celebrity-birth-charts/guillermo-del-toro-2', destination: '/celebrity-birth-charts/guillermo-del-toro', permanent: true },
      { source: '/celebrity-birth-charts/lupita-nyongo-3', destination: '/celebrity-birth-charts/lupita-nyongo', permanent: true },
      { source: '/celebrity-birth-charts/lupita-nyongo-4', destination: '/celebrity-birth-charts/lupita-nyongo', permanent: true },
      { source: '/celebrity-birth-charts/ryujin-itzy-2', destination: '/celebrity-birth-charts/ryujin-itzy', permanent: true },
      { source: '/celebrity-birth-charts/typical-gamer-2', destination: '/celebrity-birth-charts/typical-gamer', permanent: true },
      { source: '/celebrity-birth-charts/ira-glass-2', destination: '/celebrity-birth-charts/ira-glass', permanent: true },
      { source: '/celebrity-birth-charts/elizabeth-holmes-2', destination: '/celebrity-birth-charts/elizabeth-holmes', permanent: true },
      { source: '/celebrity-birth-charts/justin-jefferson-2', destination: '/celebrity-birth-charts/justin-jefferson', permanent: true },
      { source: '/celebrity-birth-charts/ranbir-kapoor-2', destination: '/celebrity-birth-charts/ranbir-kapoor', permanent: true },
      { source: '/celebrity-birth-charts/toni-morrison-2', destination: '/celebrity-birth-charts/toni-morrison', permanent: true },
      { source: '/celebrity-birth-charts/millie-bobby-brown-2', destination: '/celebrity-birth-charts/millie-bobby-brown', permanent: true },
      { source: '/celebrity-birth-charts/trevor-noah-2', destination: '/celebrity-birth-charts/trevor-noah', permanent: true },
      { source: '/celebrity-birth-charts/christopher-nolan-2', destination: '/celebrity-birth-charts/christopher-nolan', permanent: true },
      { source: '/celebrity-birth-charts/shohei-ohtani-2', destination: '/celebrity-birth-charts/shohei-ohtani', permanent: true },
      { source: '/celebrity-birth-charts/amon-ra-st-brown-2', destination: '/celebrity-birth-charts/amon-ra-st-brown', permanent: true },
      { source: '/celebrity-birth-charts/lucy-dacus-2', destination: '/celebrity-birth-charts/lucy-dacus', permanent: true },
      { source: '/celebrity-birth-charts/adin-ross-2', destination: '/celebrity-birth-charts/adin-ross', permanent: true },
      { source: '/celebrity-birth-charts/caleb-williams-2', destination: '/celebrity-birth-charts/caleb-williams', permanent: true },
      { source: '/celebrity-birth-charts/denis-villeneuve-2', destination: '/celebrity-birth-charts/denis-villeneuve', permanent: true },
      { source: '/celebrity-birth-charts/reggie-miller-2', destination: '/celebrity-birth-charts/reggie-miller', permanent: true },
      { source: '/celebrity-birth-charts/aaron-judge-2', destination: '/celebrity-birth-charts/aaron-judge', permanent: true },
      { source: '/celebrity-birth-charts/jane-goodall-2', destination: '/celebrity-birth-charts/jane-goodall', permanent: true },
      { source: '/celebrity-birth-charts/victoria-monet-3', destination: '/celebrity-birth-charts/victoria-monet', permanent: true },
      { source: '/celebrity-birth-charts/nick-lachey-2', destination: '/celebrity-birth-charts/nick-lachey', permanent: true },
      { source: '/celebrity-birth-charts/kylian-mbappe-3', destination: '/celebrity-birth-charts/kylian-mbappe', permanent: true },
      { source: '/celebrity-birth-charts/albert-einstein-2', destination: '/celebrity-birth-charts/albert-einstein', permanent: true },
      { source: '/celebrity-birth-charts/notorious-big-2', destination: '/celebrity-birth-charts/notorious-big', permanent: true },
      { source: '/celebrity-birth-charts/hila-klein-2', destination: '/celebrity-birth-charts/hila-klein', permanent: true },
      { source: '/celebrity-birth-charts/julien-baker-2', destination: '/celebrity-birth-charts/julien-baker', permanent: true },
      { source: '/celebrity-birth-charts/bob-ross-2', destination: '/celebrity-birth-charts/bob-ross', permanent: true },
      { source: '/celebrity-birth-charts/ms-dhoni-2', destination: '/celebrity-birth-charts/ms-dhoni', permanent: true },
      { source: '/celebrity-birth-charts/jacinda-ardern-2', destination: '/celebrity-birth-charts/jacinda-ardern', permanent: true },
      { source: '/celebrity-birth-charts/rosalia-3', destination: '/celebrity-birth-charts/rosalia', permanent: true },
      { source: '/celebrity-birth-charts/kai-cenat-2', destination: '/celebrity-birth-charts/kai-cenat', permanent: true },
      { source: '/celebrity-birth-charts/rege-jean-page-2', destination: '/celebrity-birth-charts/rege-jean-page', permanent: true },
      { source: '/celebrity-birth-charts/michelle-yeoh-2', destination: '/celebrity-birth-charts/michelle-yeoh', permanent: true },
      { source: '/celebrity-birth-charts/rina-sawayama-2', destination: '/celebrity-birth-charts/rina-sawayama', permanent: true },
      { source: '/celebrity-birth-charts/taylor-tomlinson-2', destination: '/celebrity-birth-charts/taylor-tomlinson', permanent: true },
      // Tier 4 — 2026-06-01 cleanup of the GSC 404 remainder. Smaller and
      // mixed: 4 more dedup orphans missed by tier-3, 6 unpublished /blog/
      // pages, 4 old /astrology-planets/{planet}/{house} URLs (route shape
      // removed — roll up to the parent planet page), 2 old /zodiac-signs/
      // compatibility URLs (same idea). See docs/GSC-404-REMAINDER-2026-06-01.md.
      { source: '/celebrity-birth-charts/marta-vieira-2', destination: '/celebrity-birth-charts/marta', permanent: true },
      { source: '/celebrity-birth-charts/jisoo-blackpink-2', destination: '/celebrity-birth-charts/jisoo', permanent: true },
      { source: '/celebrity-birth-charts/timothee-chalamet-3', destination: '/celebrity-birth-charts/timothee-hal-chalamet', permanent: true },
      { source: '/celebrity-birth-charts/nayeon-twice-2', destination: '/celebrity-birth-charts/nayeon-im', permanent: true },
      { source: '/astrology-planets/chiron/11', destination: '/astrology-planets/chiron', permanent: true },
      { source: '/astrology-planets/sun/3', destination: '/astrology-planets/sun', permanent: true },
      { source: '/astrology-planets/moon/8', destination: '/astrology-planets/moon', permanent: true },
      { source: '/astrology-planets/uranus/1', destination: '/astrology-planets/uranus', permanent: true },
      { source: '/zodiac-signs/scorpio/compatibility/virgo', destination: '/zodiac-signs/scorpio', permanent: true },
      { source: '/zodiac-signs/libra/compatibility/gemini', destination: '/zodiac-signs/libra', permanent: true },
    ]
  },
}

export default withSentryConfig(nextConfig, {
  org: 'none-ln2',
  project: 'javascript-nextjs',
  silent: true,
  // Errors only (owner 12/10: never used the Performance tab). Tracing code is
  // tree-shaken out of the browser bundle: main.js carried it on every page.
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
    excludeTracing: true,
  },
})
