import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { saturnAt } from '@/lib/saturn-return'

// The zodiac with Saturn where it is today. With a birth position, that spot sits at the top and the lit arc is how much
// of the current lap Saturn has done. Colors: signs by element, Saturn its own coin, the same as every chart on the site.
const C = 170, R1 = 162, R2 = 128, RA = 112, RS = 84
const f = (v: number) => Math.round(v * 10) / 10
// Fixed stars (golden-angle spread), so the server and the browser draw the same sky.
const STARS = Array.from({ length: 46 }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / 46) * (R2 - 8), a = i * 2.39996
  return [f(C + r * Math.cos(a)), f(C + r * Math.sin(a)), f(0.5 + ((i * 7) % 5) * 0.18), f(0.25 + ((i * 11) % 6) * 0.08)]
})

export default function SaturnWheel({ now, birth, id }: { now: number; birth?: number; id: string }) {
  const pos = saturnAt(now)
  const top = birth ?? Math.floor(pos / 30) * 30 + 15
  const pt = (lon: number, r: number) => { const a = ((90 + lon - top) * Math.PI) / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] as const }
  const lit = Math.floor((birth ?? pos) / 30) % 12, sign = SIGN_NAMES[lit], color = GROUP_COLOR[ELEMENT_OF[sign]]
  const today = SIGN_NAMES[Math.floor(pos / 30) % 12]
  const laps = birth === undefined ? 0 : Math.max(0, (pos - birth) / 360), done = laps % 1, pct = Math.floor(done * 100)
  const s = pt(pos, RS), end = pt(pos, RA), start = pt(top, RA), mark = pt(top, R2)
  return (
    <svg className="srw" viewBox="0 0 340 340" role="img" aria-label={birth === undefined
      ? `The zodiac, with Saturn in ${today} today.`
      : `Your Saturn is in ${sign}. Saturn is in ${today} today, ${pct}% of the way through lap ${Math.floor(laps) + 1}.`}>
      <defs>
        <radialGradient id={`${id}-sky`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#2B3470" /><stop offset="1" stopColor="#181E44" /></radialGradient>
        <linearGradient id={`${id}-lit`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".14" /></linearGradient>
      </defs>
      <circle cx={C} cy={C} r={R2} fill={`url(#${id}-sky)`} />
      <g fill="#C3CBFF">{STARS.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={p[2]} opacity={p[3]} />)}</g>
      {SIGN_NAMES.map((name, i) => {
        const a = pt(i * 30, R1), b = pt(i * 30 + 30, R1), c = pt(i * 30 + 30, R2), d = pt(i * 30, R2), m = pt(i * 30 + 15, (R1 + R2) / 2), el = GROUP_COLOR[ELEMENT_OF[name]], on = i === lit
        return (
          <g key={name}>
            <path d={`M${a[0]} ${a[1]}A${R1} ${R1} 0 0 0 ${b[0]} ${b[1]}L${c[0]} ${c[1]}A${R2} ${R2} 0 0 1 ${d[0]} ${d[1]}Z`} fill="#1C2245" stroke="#2E3663" />
            <path d={`M${a[0]} ${a[1]}A${R1} ${R1} 0 0 0 ${b[0]} ${b[1]}L${c[0]} ${c[1]}A${R2} ${R2} 0 0 1 ${d[0]} ${d[1]}Z`} fill={el} opacity={on ? 1 : 0.16} />
            <svg x={m[0] - 10} y={m[1] - 10} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={on ? '#141833' : el} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=1#${name.toLowerCase()}`} /></svg>
          </g>
        )
      })}
      {birth !== undefined ? (
        <>
          <circle cx={C} cy={C} r={RA} fill="none" stroke="#2E3663" strokeWidth={6} />
          {done > 0.004 ? <path className="srw-arc" pathLength={1} d={`M${start[0]} ${start[1]}A${RA} ${RA} 0 ${done > 0.5 ? 1 : 0} 0 ${end[0]} ${end[1]}`} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" /> : null}
          <line x1={mark[0]} y1={mark[1]} x2={start[0]} y2={start[1] + 6} stroke="#fff" strokeWidth={3} strokeLinecap="round" />
        </>
      ) : null}
      <circle cx={s[0]} cy={s[1]} r={25} fill={DISC.SATURN} opacity={0.2} />
      <circle cx={s[0]} cy={s[1]} r={18} fill={DISC.SATURN} />
      <circle cx={s[0]} cy={s[1]} r={18} fill={`url(#${id}-lit)`} />
      <svg x={s[0] - 12} y={s[1] - 12} width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#141833" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" overflow="visible"><use href="/icons.svg?v=1#saturn" /></svg>
      <text x={C} y={C + 6} textAnchor="middle" className="srw-big">{birth === undefined ? today : `${pct}%`}</text>
      <text x={C} y={C + 26} textAnchor="middle" className="srw-small">{birth === undefined ? 'Saturn today' : `of lap ${Math.floor(laps) + 1}`}</text>
    </svg>
  )
}
