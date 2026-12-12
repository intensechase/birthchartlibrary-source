import type { NextApiRequest, NextApiResponse } from 'next'

// RETIRED 2026-12-12 (owner OK). Guest sign-up for the daily horoscope email. The horoscope was tabled 12/8 and its
// sign-up form (GuestHoroscopeSignup) was on no page; the one row in guest_subscribers (the owner's test) was deleted
// 12/12 and the privacy page no longer mentions horoscope emails. 410 Gone, like /api/interpretations-bulk.
export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400')
  return res.status(410).json({ error: 'Gone: the horoscope email sign-up was retired on 2026-12-12.' })
}
