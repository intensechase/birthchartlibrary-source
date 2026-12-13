import type { GetServerSideProps } from 'next'

// robots.txt, one group for every crawler.
//
// /api/ stays closed (data endpoints), with two exceptions crawlers need to see
// the pages as readers do: /api/og (share images) and /api/img (celebrity
// photos). Until 12/13 the photos were blocked too, so Google's own render of
// every profile showed no photo (GSC live test, tom-hanks).
//
// The old Mediapartners-Google group (AdSense crawler limited to quality bios
// by name, docs/GOOGLE-APPROVAL-CHECKLIST-2026-07-23.md) was removed 12/13:
// it hid template pages that share the /celebrity-birth-charts/ path, and
// those pages have answered 404 since 11/9, so it had nothing left to hide.
const RULES = [
  'User-agent: *',
  'Allow: /',
  'Allow: /api/og',
  'Allow: /api/img/',
  'Disallow: /api/',
  'Disallow: /account',
  'Disallow: /admin',
  'Disallow: /daily-horoscope',
  // The calculator (/birth-chart) is public; saved charts (/birth-chart/<id>)
  // hold people's birth details and stay out of search (owner 11/21).
  'Disallow: /birth-chart/',
  'Disallow: /login',
  'Disallow: /signup',
  'Disallow: /celebrity-birth-charts?*',
  'Disallow: /opengraph-image',
  '',
  'Sitemap: https://birthchartlibrary.com/sitemap.xml',
]

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('Content-Type', 'text/plain')
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400')
  res.write(RULES.join('\n'))
  res.end()
  return { props: {} }
}

export default function Robots() { return null }
