import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import type { CelebView } from '@/lib/redesign/celeb-view'
import type { PhotoCredit as Credit } from '@/lib/photo-credit'
import PhotoCredit from '@/components/PhotoCredit'
import Icon from '@/components/Icon'
import { formatBirthDate, formatBirthTime } from '@/lib/format-birth'
import { AdbCredit } from '@/components/AdbCredit'
import { RATING_SHORT } from '@/lib/birth-time-source'
import { BODY_ORDER, BODY_NAME, BODY_ICON, SIGN_NAMES, GROUP_COLOR, DISC, ELEMENT_OF, interceptedIn, isWholeSignCusps } from '@/lib/redesign/astro'
import CardSheet from './CardSheet'
import FindPlacement from './FindPlacement'
import { withExtras, type PageExtras } from '@/lib/redesign/card-texts'
import { signLine } from '@/lib/redesign/sign-line'
import ScrollRow from './ScrollRow'
import { CardLink } from './cards'
import { Disc, GroupMark } from './Disc'
import { PlanetRow, HouseRow, AspectRow } from './Rows'
import SkyDiagram from './SkyDiagram'
import WheelBox from './WheelBox'
import AdSlot from './AdSlot'
import { Face } from './HomePage'
import { shortName, shortNames } from '@/lib/short-name'
import { track } from '@/lib/track'
import { chineseYearOf, getChineseZodiac, ANIMAL_CHAR } from '@/lib/chinese-zodiac'
import { countEvent } from '@/lib/been-here'
import { foldLines, FOLDS, type Fold } from '@/lib/redesign/fold-lines'

// The celebrity page, Planisphere layout (working model, build list step 4).
// Order: who and when, Big Three, the sky at birth, then Planets, Houses,
// Aspects and Details behind a sticky tab bar, then the written profile and
// people to read next. Ads only after the answer. Every card is in the HTML.
export interface CelebPageProps {
  view: CelebView
  celeb: { name: string; slug: string; birth_date: string; birth_time: string | null; birth_city: string; image_proxy: string | null; photo_credit: Credit | null; category: string | null }
  bio: string
  bornSameDay: { name: string; slug: string; image_url: string | null; year: number }[]
  chartTwins: { name: string; slug: string; image_url: string | null; matchLabel: string; adb?: string | null; face?: { src?: string; sign: string } }[]
  // The full list of people who share these signs (Celebrity twins). total = how many share all three.
  twinsLink?: { href: string; total?: number } | null
  couplePairs: { href: string; otherName: string; otherSlug: string; otherSign: string | null }[]
  // A visitor's own chart (stage 'mine'): same reading, no bio, photo or people.
  // line = under the Big Three, foot = after the chart, plain = no sentences (an
  // answer strip above already says them).
  // mid: right after "What stands out" (the guest reading teaser, design review #18, 12/10).
  personal?: { title: string; whose: string; top?: ReactNode; line?: ReactNode; mid?: ReactNode; foot?: ReactNode; plain?: boolean }
  // Disputed births (owner 11/19): one tab per other credible account.
  births?: CelebBirths | null
  // Celebrity pages: where the card texts load from (lib/redesign/card-texts.ts); absent when the view carries them.
  cardTexts?: string | null
  // A chart without a written profile (pages/celebrity-birth-charts/chart/[slug].tsx).
  // dateNote: a line under the birth date (old-calendar births).
  chartOnly?: { dateNote: string | null }
}

// Card texts on demand (game plan 3b, 12/11): fetched once, at the reader's first sign of life (a mouse move, a touch,
// including the first scroll on a phone, or a key press), when a card is open, or when Whole Sign was the saved choice.
// That is seconds before anyone opens a card, so the text is usually already here. Bots that never
// touch the page never ask; BCL's API isn't cached at Cloudflare, so this keeps the server's work to real readers.
function usePageTexts(url: string | null | undefined, open: boolean) {
  const [texts, setTexts] = useState<PageExtras | null>(null)
  const [failed, setFailed] = useState(false)
  const asked = useRef(false)
  const gaveUp = useRef(false) // after a failure only "Try again" or opening a card asks again, never a mouse move
  const need = useCallback(() => {
    if (!url || asked.current) return
    asked.current = true
    gaveUp.current = false
    setFailed(false)
    fetch(url).then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((t: PageExtras) => setTexts(t))
      .catch(() => { asked.current = false; gaveUp.current = true; setFailed(true) })
  }, [url])
  useEffect(() => { if (open) need() }, [open, need])
  useEffect(() => {
    if (!url) return
    const onIntent = () => { if (!gaveUp.current) need() }
    const kinds = ['pointermove', 'pointerdown', 'keydown'] as const
    kinds.forEach(k => document.addEventListener(k, onIntent, { capture: true, passive: true }))
    return () => kinds.forEach(k => document.removeEventListener(k, onIntent, { capture: true }))
  }, [url, need])
  return { texts, failed, retry: need }
}

export interface CelebBirths {
  mainLabel: string
  alts: { key: string; label: string; date: string; time: string | null; reading: string; view: CelebView }[]
}

const parasOf = (t: string) => t.replace(/\r\n/g, '\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)

const TABS = [['planets', 'Planets'], ['houses', 'Houses'], ['aspects', 'Aspects'], ['details', 'Details']] as const
const ROLE: Record<string, string> = { sun: 'Sun', moon: 'Moon', rising: 'Rising' }
const signOf = (lon: number) => SIGN_NAMES[Math.floor((((lon % 360) + 360) % 360) / 30)]

// signLine moved to lib/redesign/sign-line.ts (12/13); re-exported for ChartTool.
export { signLine }

// "Sagittarius or Capricorn" breaks after "or" when the tile is narrow, never
// inside a sign name.
function SignName({ sign }: { sign: string }) {
  const [a, b] = sign.split(' or ')
  return b ? <><span className="sw">{a} or</span> <span className="sw">{b}</span></> : <>{sign}</>
}

function useExact(): [boolean, (v: boolean) => void] {
  const [exact, setExact] = useState(false)
  useEffect(() => { try { setExact(localStorage.getItem('bcl-exact') === '1') } catch { /* private mode */ } }, [])
  return [exact, (v: boolean) => { setExact(v); try { localStorage.setItem('bcl-exact', v ? '1' : '0') } catch { /* private mode */ } }]
}

// Placidus (the site's standard) or Whole Sign houses, remembered on this device (12/9 switch).
function useHouseSystem(): [boolean, (v: boolean) => void] {
  const [ws, setWs] = useState(false)
  useEffect(() => { try { setWs(localStorage.getItem('bcl-houses') === 'W') } catch { /* private mode */ } }, [])
  return [ws, (v: boolean) => { setWs(v); try { localStorage.setItem('bcl-houses', v ? 'W' : 'P') } catch { /* private mode */ } }]
}

function useActiveTab(ids: string[]) {
  const [cur, setCur] = useState('')
  useEffect(() => {
    const on = () => {
      let c = ''
      for (const id of ids) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 140) c = id }
      setCur(c)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [ids.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  return cur
}

export default function CelebPage({ view: leanBase, celeb: baseCeleb, bio, bornSameDay, chartTwins, twinsLink, couplePairs, personal, births: leanBirths, cardTexts, chartOnly }: CelebPageProps) {
  const router = useRouter()
  const [wholeSign, setWholeSign] = useHouseSystem()
  const pageTexts = usePageTexts(cardTexts, typeof router.query.card === 'string' || wholeSign)
  const t = pageTexts.texts
  const baseView = useMemo(() => (t?.main ? withExtras(leanBase, t.main) : leanBase), [leanBase, t])
  const births = useMemo(() => (leanBirths && t ? { ...leanBirths, alts: leanBirths.alts.map(a => (t[a.key] ? { ...a, view: withExtras(a.view, t[a.key]) } : a)) } : leanBirths), [leanBirths, t])
  // Dome hand-off (owner 12/10): one dome on screen at a time. The side-panel dome waits until
  // the top one has scrolled away. Starts "held", since the page opens with the top dome in view.
  const skyRef = useRef<HTMLDivElement>(null)
  const [topSky, setTopSky] = useState(true)
  useEffect(() => {
    const el = skyRef.current
    if (!el || typeof IntersectionObserver === 'undefined') { setTopSky(false); return }
    const io = new IntersectionObserver(([e]) => setTopSky(e.isIntersecting), { rootMargin: '-64px 0px 0px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [baseCeleb.slug])
  useEffect(() => { countEvent(chartOnly ? 'library_view' : 'chart_view', baseCeleb.slug) }, []) // eslint-disable-line react-hooks/exhaustive-deps -- game plan 2d: chart pages viewed (once per load)
  // The registered chart is the default tab; ?birth=<key> opens another account.
  const [tab, setTab] = useState('main')
  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get('birth')
    if (k && births?.alts.some(a => a.key === k)) setTab(k)
  }, [births])
  const pick = (k: string) => {
    setTab(k)
    const u = new URL(window.location.href)
    if (k === 'main') u.searchParams.delete('birth'); else u.searchParams.set('birth', k)
    window.history.replaceState(window.history.state, '', u.pathname + u.search + u.hash)
  }
  const alt = births?.alts.find(a => a.key === tab) ?? null
  const pView = alt ? alt.view : baseView // Placidus: the sky picture and above/below the horizon
  // Whole Sign on a lean page: the switch shows at once (hasWholeSign); the layer arrives with the card texts.
  const ws = wholeSign ? pView.wholeSign : undefined
  const hasWs = !!(pView.wholeSign || pView.hasWholeSign)
  // Whole Sign swaps only what depends on house lines; the header, aspects and sky stay as they are.
  const view = ws ? { ...pView, bodies: ws.bodies, cusps: ws.cusps, fortuneHouse: ws.fortuneHouse, standsOut: ws.standsOut, cards: { ...pView.cards, ...ws.cards } } : pView
  const celeb = alt ? { ...baseCeleb, birth_date: alt.date, birth_time: alt.time } : baseCeleb
  const [exact, setExact] = useExact()
  const [aspFocus, setAspFocus] = useState<string | null>(null) // aspects filtered to one planet
  const tabs = TABS.filter(([id]) => id !== 'houses' || view.cusps)
  // Phones, other people's charts only (owner 1/1/2027): the four chart sections fold to one row each, and What
  // stands out shows three. All of it stays in the HTML; styles/redesign.css does the folding, so computers and
  // print show everything.
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const lines = useMemo(() => (personal ? null : foldLines(view)), [view, personal])
  useEffect(() => {
    // A link straight to a section (#houses) opens it.
    const on = () => { const id = window.location.hash.slice(1); if ((FOLDS as readonly string[]).includes(id)) setOpened(s => new Set(s).add(id)) }
    on()
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const toggle = (id: Fold | 'stands-out') => {
    if (!opened.has(id)) track('chart_fold', id)
    setOpened(s => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n })
  }
  const foldOf = (id: Fold) => (lines ? { className: `cfold${opened.has(id) ? ' open' : ''}` } : {})
  const foldButton = (id: Fold) => lines ? (
    <button type="button" className="foldbtn" aria-expanded={opened.has(id)} onClick={() => toggle(id)}>
      <span><b>{TABS.find(t => t[0] === id)![1]}</b><small>{lines[id]}</small></span>
      <span className="chev" aria-hidden="true">›</span>
    </button>
  ) : null
  const active = useActiveTab(tabs.map(t => t[0]))
  const first = personal ? celeb.name.split(' ')[0] : shortName(celeb.name, celeb.slug)
  const whose = personal ? personal.whose : `${first}’s`
  // Date and time on one line, the place on the next (owner, 11/20).
  const czYear = celeb.birth_date ? chineseYearOf(String(celeb.birth_date)) : null
  const cz = czYear ? { year: czYear, ...getChineseZodiac(czYear) } : null
  const when = [formatBirthDate(celeb.birth_date), celeb.birth_time ? formatBirthTime(celeb.birth_time) : null].filter(Boolean).join(', ')
  const cityShort = celeb.birth_city.split(',')[0]
  const bodies = BODY_ORDER.flatMap(id => view.bodies.filter(b => b.id === id))
  // Above the horizon = Placidus houses 7 to 12 (the horizon is the 1st/7th line there), whichever
  // house system is showing.
  const pBodies = BODY_ORDER.flatMap(id => pView.bodies.filter(b => b.id === id))
  const above = new Set(pBodies.filter(b => (b.house ?? 0) >= 7).map(b => b.id))
  const up = bodies.filter(b => above.has(b.id)), down = bodies.filter(b => b.house && !above.has(b.id))
  const paras = bio.replace(/\r\n/g, '\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
  // Opening paragraph goes up top only when there is more to read below it.
  const lead = !personal && paras.length > 1, start = lead ? 1 : 0
  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(id)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
  }
  const tierText = !view.tier ? '' : view.tier.tier === 'No time' ? 'No birth time' : view.tier.tier === 'Unrated' ? 'Time not rated yet' : `Time rated ${view.tier.tier}: ${RATING_SHORT[view.tier.tier]}`
  const tierCls = view.tier && (view.tier.tier === 'No time' || view.tier.tier === 'Unrated') ? 'tier none' : 'tier'
  // The reader's next step from someone they're curious about: how they match. Comparing collects
  // their chart too (and fills it in for a signed in reader), so it leads; making a chart alone is the
  // fallback. Owner 12/1 (docs/2026-12-01-FUNNEL-REVIEW.md A): a copy right after the Big Three and the
  // wheel, as well as the one at the end; each click is counted (B) by where it was. The top copy is
  // the compact one that plan asked for (one line, same buttons); design review #32, 12/10: it had
  // been the full box twice, word for word.
  const invite = (place: 'top' | 'bottom') => (
    <div className={`invite${place === 'top' ? ' slim' : ''}`}>
      {place === 'top' ? (
        <p>How does your chart meet {celeb.name}’s?</p>
      ) : (
        <div>
          <h2>You and {celeb.name}</h2>
          <p>See where your chart and {celeb.name}’s meet, planet by planet. Free, and private unless you share it.</p>
        </div>
      )}
      <div className="invite-acts">
        <Link href={`/calculators/synastry?celebrity=${celeb.slug}`} className="btn" onClick={() => track('compare_clicked', chartOnly ? `library-${place}` : place)}>Compare our charts</Link>
        <Link href={`/birth-chart?ref=${chartOnly ? 'library' : 'celeb'}`} className="tlink">Or just make my chart</Link>
      </div>
    </div>
  )

  return (
    <CardSheet view={view} key={tab} texts={pageTexts}>
      <div className="wrap wide">
        {personal?.top}
        <div className={`herogrid${view.hasTime && view.asc != null ? '' : ' solo'}`}>
          <header className="hero">
            <div className="who">
              {celeb.image_proxy && !personal ? <img src={celeb.image_proxy} alt={celeb.name} width={56} height={56} onError={e => { e.currentTarget.style.display = "none"; e.currentTarget.parentElement?.querySelector('.hcredit')?.setAttribute('hidden', '') }} /> : null}
              <div>
                <div className="eyebrow">{view.hasTime ? `The sky over ${cityShort}` : `Born in ${cityShort}`}</div>
                {/* Credit next to the photo, not 9 screens below it (design review #34, 12/10). */}
                {celeb.image_proxy && !personal ? <PhotoCredit credit={celeb.photo_credit} className="credit hcredit" /> : null}
              </div>
            </div>
            <h1>{personal ? personal.title : view.hasTime && !chartOnly ? `The moment ${celeb.name} was born` : `${celeb.name}’s birth chart`}</h1>
            <p className="when">
              <span>{when}</span>
              <span>{celeb.birth_city}</span>
              {view.tier ? (
                <CardLink card="birth-time" className={tierCls} label={`${tierText}. What this means`}>
                  <b>{RATING_SHORT[view.tier.tier] ? view.tier.tier : '?'}</b>
                  {tierText}
                </CardLink>
              ) : null}
              {view.tier?.url && !personal ? <AdbCredit url={view.tier.url} collector={view.tier.collector} /> : null}
            </p>
            {chartOnly?.dateNote ? <p className="note">{chartOnly.dateNote}</p> : null}
            {births && !personal ? (
              <div className="births" role="group" aria-label={`Accounts of ${first}’s birth`}>
                <p>There is more than one account of {first}’s birth. Each one gives a different chart.</p>
                <div className="bchips">
                  {[{ key: 'main', label: births.mainLabel }, ...births.alts].map(t => (
                    <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => pick(t.key)}>{t.label}</button>
                  ))}
                </div>
              </div>
            ) : null}
            <div className={`big3${personal && !personal.plain ? ' said' : ''}`}>
              {view.bigThree.map(b => (
                <CardLink key={b.card} card={b.card} className="b3" label={b.label}>
                  <Disc disc={b.disc} size={32} />
                  <span>
                    <b><SignName sign={b.sign} /></b><small>{ROLE[b.card]}</small>
                    {personal && !personal.plain ? <em>{view.said?.[b.card] || signLine(view, b.card, b.sign) || 'It changed sign that day, so it could be either.'}</em> : null}
                  </span>
                </CardLink>
              ))}
            </div>
            {!view.hasTime ? (
              <p className="notime">
                {personal ? 'Without a birth time, the' : `There is no reliable birth time for ${celeb.name}, so the`} rising sign, houses and sky picture are left out rather than guessed. {view.signChanges.length
                  ? `${view.signChanges.map(c => `The ${c.name} changed sign that day (${c.when === 'later' ? `${c.noon} to ${c.alt}` : `${c.alt} to ${c.noon}`}), so it could be either.`).join(' ')}`
                  : 'Every planet below is by sign, which the birth date settles.'}{' '}
                <CardLink card="birth-time">Why</CardLink>
              </p>
            ) : null}
            {personal ? <FindPlacement view={view} /> : null}
            {personal?.line}
          </header>
          {view.hasTime && view.asc != null ? (
            <div className="sky" ref={skyRef}>
              <SkyDiagram bodies={pBodies} asc={view.asc} mc={view.mc} slug={celeb.slug} city={cityShort} name={celeb.name} stellium={!!view.cards.stellium} />
              <p className="skynote">Choose a planet to read about it{view.cusps && view.mc != null ? <>, or <a href="#chart-wheel">read this chart on the wheel</a></> : null}.</p>
              {view.cusps && view.mc != null ? (
                <WheelBox title={personal ? personal.title : celeb.name} when={when} place={celeb.birth_city} houses={hasWs ? { whole: wholeSign, set: setWholeSign } : undefined} bodies={view.bodies} aspects={view.aspects} asc={view.asc} mc={view.mc} cusps={view.cusps} lilith={view.lilith}
                  system={ws || isWholeSignCusps(view.cusps) ? 'Whole Sign houses' : 'Placidus houses'} kite={pView.kite} />
              ) : null}
            </div>
          ) : null}
          {/* Every account's reading is in the HTML (unique text); only the open tab's shows. */}
          {births?.alts.map(a => (
            <div className="lead altread" key={a.key} hidden={a.key !== tab}>
              {parasOf(a.reading).map((p, i) => <p key={i}>{p}</p>)}
              <a href="#profile" onClick={jump('profile')}>Keep reading about {first}</a>
            </div>
          ))}
          {lead && !alt ? (
            <div className="lead">
              <p>{paras[0]}</p>
              <a href="#profile" onClick={jump('profile')}>Keep reading about {first}</a>
            </div>
          ) : null}
          {personal ? null : invite('top')}
        </div>
        <AdSlot label="Ad 1: after the answer" off={view.noAds} />
      </div>

      <nav className={`tabs${personal ? '' : ' nophone'}`} aria-label="Chart sections">
        <div className="tabin">
          {tabs.map(([id, label]) => <a key={id} href={`#${id}`} onClick={jump(id)} aria-current={active === id ? 'true' : undefined}>{label}</a>)}
          {personal || !paras.length ? null : <a href="#profile" onClick={jump('profile')} aria-current={active === 'profile' ? 'true' : undefined}>Profile</a>}
        </div>
      </nav>

      <div className="wrap wide layout">
        <div className="main">
        <div className="cols">
          {view.standsOut?.length ? (
            <section id="stands-out">
              <h2>What stands out</h2>
              <p className="lede">The things an astrologer would mention first. Choose one to read it.</p>
              <div className={`list${lines && !opened.has('stands-out') ? ' three' : ''}`}>
                {view.standsOut.map(f => (
                  <CardLink key={f.card + f.title} card={f.card} className="hrow feat">
                    <span className="ficons">{(() => {
                      // One style for every row (owner 12/10): planets and signs as their colored discs,
                      // an aspect's glyph between two planet discs, an element as its colored mark.
                      const big = f.icons.length === 1
                      return f.icons.map((ic, i) => {
                        const body = BODY_ORDER.find(b => BODY_ICON[b] === ic)
                        if (body && DISC[body]) return <Disc key={i} disc={{ color: DISC[body], icon: ic }} size={big ? 36 : 26} iconSize={big ? 18 : 15} />
                        const sign = SIGN_NAMES.find(s => s.toLowerCase() === ic)
                        if (sign) return <Disc key={i} disc={{ color: GROUP_COLOR[ELEMENT_OF[sign]], icon: ic }} size={36} iconSize={18} />
                        if (ic === 'kite') return <Disc key={i} disc={{ color: view.cards.kite?.disc.color ?? DISC.SUN, icon: ic }} size={36} iconSize={18} />
                        if (ic.endsWith('-mark')) { const el = ic.charAt(0).toUpperCase() + ic.slice(1, -5); return <Disc key={i} disc={{ color: GROUP_COLOR[el], mark: el }} size={36} iconSize={18} /> }
                        return <span key={i} className="asp"><Icon name={ic} size={16} /></span>
                      })
                    })()}</span>
                    <span><b className="hsign">{f.title}</b><span className="hkeys">{f.note}</span></span>
                    <span className="chev" aria-hidden="true">›</span>
                  </CardLink>
                ))}
              </div>
              {lines && view.standsOut.length > 3 && !opened.has('stands-out') ? <button type="button" className="more3" onClick={() => toggle('stands-out')}>Show {view.standsOut.length - 3} more</button> : null}
            </section>
          ) : null}
          {personal?.mid}
          {lines ? <h2 className="foldhead">The full chart</h2> : null}

          <section id="planets" {...foldOf('planets')}>
            {foldButton('planets')}
            <div className="shead">
              <h2>Planets</h2>
              {view.hasTime ? (
                <button className="toggle" aria-pressed={exact} onClick={() => setExact(!exact)}>
                  Exact degrees <span className="knob" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <p className="lede">{view.hasTime ? `Where each one stood, and the sign and house it was in${ws ? ', in Whole Sign houses' : ''}.` : 'Where each planet was, midnight to midnight.'}</p>
            {view.hasTime ? (
              <>
                <h3 className="group">Up in the sky</h3>
                <div className="list">{up.map(b => <PlanetRow key={b.id} b={b} exact={exact} />)}</div>
                <h3 className="group">Below the horizon, out of sight</h3>
                <div className="list">{down.map(b => <PlanetRow key={b.id} b={b} exact={exact} />)}</div>
              </>
            ) : (
              <div className="list">{bodies.map(b => <PlanetRow key={b.id} b={b} exact={exact} />)}</div>
            )}
          </section>

          <AdSlot label="Ad 2: between Planets and Houses" off={view.noAds} />

          {view.cusps ? (
            <section id="houses" {...foldOf('houses')}>
            {foldButton('houses')}
              <div className="shead">
                <h2>Houses</h2>
                {hasWs ? (
                  <button className="toggle" aria-pressed={wholeSign} onClick={() => setWholeSign(!wholeSign)}>
                    Whole Sign <span className="knob" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <p className="lede">Twelve areas of life{hasWs ? (
                <>. {wholeSign ? 'Whole Sign houses: each sign is one house.' : 'Placidus houses, the site’s standard.'} Another app may use the other system. <Link href="/learn/house-systems">How house systems differ</Link></>
              ) : isWholeSignCusps(view.cusps!) ? (
                // Far-north fallback in calculate.ts (design review #28, 12/10): say why there is no switch.
                <>. Placidus houses can’t be drawn this far from the equator, so this chart uses Whole Sign houses: each sign is one house. <Link href="/learn/house-systems">How house systems differ</Link></>
              ) : ', each starting in a sign.'}</p>
              <div className="list">
                {Array.from({ length: 12 }, (_, i) => i + 1).map(h => (
                  <HouseRow key={h} h={h} sign={signOf(view.cusps![h])} cuspDeg={view.cusps![h] % 30} inside={bodies.filter(b => b.house === h)} exact={exact} fortune={view.fortuneHouse === h} intercepted={interceptedIn(view.cusps!, h)} repeats={signOf(view.cusps![h]) === signOf(view.cusps![h === 1 ? 12 : h - 1])} />
                ))}
              </div>
            </section>
          ) : null}

          <section id="aspects" {...foldOf('aspects')}>
            {foldButton('aspects')}
            <h2>Aspects</h2>
            <p className="lede">{view.hasTime ? `The angles between ${whose} planets, found with the site’s standard orbs. The number is how far each is from exact; the smaller, the stronger.` : `The angles between ${whose} planets that held all day, whatever the birth time.`}</p>
            {view.aspects.length ? (
              <>
                {/* Tap a planet to see every aspect it makes, from its side; "All" is the grouped list. */}
                <ScrollRow className="filters aspfilter" label="Show aspects for one planet">
                  {[null, ...BODY_ORDER.filter(id => view.aspects.some(x => x.a === id || x.b === id))].map(id => (
                    <button key={id ?? 'all'} type="button" aria-pressed={aspFocus === id} onClick={e => { setAspFocus(id); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }}>
                      {id ? <Icon name={BODY_ICON[id]} size={16} /> : null}{id ? BODY_NAME[id] : 'All'}
                    </button>
                  ))}
                </ScrollRow>
                {aspFocus ? (
                  <div>
                    <h3 className="group">Everything {BODY_NAME[aspFocus]} connects to</h3>
                    {view.aspects.filter(x => x.a === aspFocus || x.b === aspFocus).map(x => <AspectRow key={x.key} x={x} exact={exact} from={aspFocus} />)}
                  </div>
                ) : (
                  BODY_ORDER.filter(id => view.aspects.some(x => x.a === id)).map(id => (
                    <div key={id}>
                      <h3 className="group">{BODY_NAME[id]}</h3>
                      {view.aspects.filter(x => x.a === id).map(x => <AspectRow key={x.key} x={x} exact={exact} />)}
                    </div>
                  ))
                )}
              </>
            ) : <p className="note">{view.hasTime ? 'No major aspects within the standard orbs.' : 'No major aspect held all day.'}</p>}
          </section>

          <section id="details" {...foldOf('details')}>
            {foldButton('details')}
            <h2>Details</h2>
            <p className="lede">The bigger patterns in the chart, and {whose} numbers.</p>
            <h3 className="sub">At a glance</h3>
            <div className="glance">
              {view.tiles.map((t, i, all) => (
                // The last tile fills its row instead of sitting alone (owner 12/10).
                <CardLink key={t.label} card={t.card} className={`tile${i === all.length - 1 ? ` last${all.length % 2 ? ' odd2' : ''}${all.length % 3 === 1 ? ' rem1' : all.length % 3 === 2 ? ' rem2' : ''}` : ''}`}>
                  <small>{t.label}</small>
                  <span>{t.value}<span className="more" aria-hidden="true">›</span></span>
                </CardLink>
              ))}
            </div>
            {view.groups.map(g => (
              <div className="pat" key={g.name}>
                <h3 className="sub">{g.name}</h3>
                {/* One graphic, not two (design review #10, 12/10): each row fills by its share of the ten. */}
                <div className="list">
                  {g.members.map(m => (
                    <CardLink key={m.m} card={m.m.toLowerCase()} className="prow fill" style={{ ['--c' as string]: GROUP_COLOR[m.m], ['--fill' as string]: `${m.n * 10}%`, ['--fill2' as string]: `${Math.max(m.max, m.n) * 10}%` }}>
                      <span className="pmark coin" style={{ ['--c' as string]: GROUP_COLOR[m.m] }}><GroupMark m={m.m} size={18} color="#141833" sw={2.2} /></span>
                      <span className="pname2">{m.m}</span>
                      <span className={`pill ${m.status}`}>{m.max > m.n ? `${m.n} ${m.max === m.n + 1 ? 'or' : 'to'} ${m.max}` : m.n} of 10{m.status === 'lacking' ? ', missing' : m.status === 'dominant' ? ', strongest' : ''}</span>
                    </CardLink>
                  ))}
                </div>
              </div>
            ))}
            <p className="note">Counted from the ten planets, Sun to Pluto.{view.groups.some(g => g.members.some(m => m.max > m.n)) ? ' A planet that changed sign that day could count either way.' : ''}</p>
            {view.numbers.length || cz ? (
              // Extras (owner 12/8): other traditions people enjoy, labeled so they read as add-ons,
              // not part of the astrology above.
              <div className="extras">
                <p className="xlabel">Extras</p>
                <p className="lede">Not astrology, but worked out from the same birth date: two other traditions people enjoy alongside it.</p>
              {view.numbers.length ? (
                <>
                  <h3 className="sub">Numerology</h3>
                  <p className="lede">{view.numbers.some(n => n.key === 'destiny') ? 'Also uses the full birth name.' : view.numbers.some(n => n.key === 'personal-year') ? 'Life Path and Personal Year.' : 'Worked out from the birth date.'}</p>
                  <div className="nums">
                    {view.numbers.map(n => (
                      <CardLink key={n.key} card={n.key} className="ntile"><small>{n.name}</small><b>{n.shown ?? n.value}</b><span>{n.keyword}</span></CardLink>
                    ))}
                  </div>
                </>
              ) : null}
              {cz ? (
                <>
                  <h3 className="sub">Chinese zodiac</h3>
                  <p className="lede">The Chinese year starts at the new year in late January or February.</p>
                  <div className="nums">
                    <Link href={`/chinese-zodiac/year/${cz.year}`} className="ntile cz"><small>{cz.year} Chinese year</small><b>{ANIMAL_CHAR[cz.animal]}</b><span>{cz.element} {cz.animal}</span></Link>
                  </div>
                </>
              ) : null}
              </div>
            ) : null}
          </section>
        </div>

        {personal ? null : (<>
        {/* A chart with no written profile yet has no section for one (owner 12/30). */}
        {paras.length ? <section id="profile">
          <h2>{lead ? `More about ${celeb.name}` : `About ${celeb.name}`}</h2>
          <div className="bio">
            {/* The first paragraph already sits under the name, so the profile picks up from the second. */}
            {paras.slice(start, start + 3).map((p, i) => <p key={i + start}>{p}</p>)}
            {paras.length - start > 4 ? <AdSlot label="Ad 3: inside the profile" off={view.noAds} /> : null}
            {paras.slice(start + 3).map((p, i) => <p key={i + start + 3}>{p}</p>)}
            {/* One line where the story ends (owner 12/29); counted apart from the two boxes. */}
            <p><Link href={`/calculators/synastry?celebrity=${celeb.slug}`} className="tlink" onClick={() => track('compare_clicked', 'bio')}>Compare your chart with {celeb.name}’s</Link></p>
          </div>
        </section> : null}

        <AdSlot label="Ad 4: before Read next" off={view.noAds} />

        {bornSameDay.length || chartTwins.length || couplePairs.length ? (
          <section>
            <h2>Read next</h2>
            {chartTwins.length ? (
              <>
                <h3 className="sub">Similar Big Three</h3>
                <div className="people">
                  {chartTwins.map(p => (
                    <div className="mwrap" key={p.slug}><Link href={`/celebrity-birth-charts/${p.slug}`} className="person">
                      {p.face ? <Face name={p.name} src={p.face.src} sign={p.face.sign} size={48} /> : <img src={`/api/img/${p.slug}`} alt="" width={48} height={48} loading="lazy" />}
                      <span><b>{p.name}</b><small>Same {p.matchLabel.replace(' & ', ' and ')}</small></span>
                    </Link>{p.adb ? <AdbCredit url={p.adb} name={p.name} /> : null}</div>
                  ))}
                </div>
                {twinsLink ? <p className="note twinsall"><Link className="tlink" prefetch={false} rel="nofollow" href={twinsLink.href}>{twinsLink.total ? `See all ${twinsLink.total.toLocaleString('en-US')} who share ${whose} Sun, Moon, and rising` : `See who shares ${whose} signs`}</Link></p> : null}
              </>
            ) : null}
            {bornSameDay.length ? (
              <>
                <h3 className="sub">Born around the same day</h3>
                <div className="people">
                  {bornSameDay.map(p => (
                    <Link key={p.slug} href={`/celebrity-birth-charts/${p.slug}`} className="person">
                      <img src={`/api/img/${p.slug}`} alt="" width={48} height={48} loading="lazy" />
                      <span><b>{p.name}</b><small>Born {p.year}</small></span>
                    </Link>
                  ))}
                </div>
              </>
            ) : null}
            {couplePairs.length ? (
              <>
                <h3 className="sub">Couples</h3>
                <div className="people">
                  {couplePairs.map(c => (
                    <Link key={c.href} href={c.href} className="person">
                      <span className="disc" style={{ width: 48, height: 48, background: 'rgb(var(--rd-panel2))', color: 'rgb(var(--rd-ink))' }}><Icon name="venus" size={20} /></span>
                      <span><b>{shortNames(celeb, { name: c.otherName, slug: c.otherSlug }).join(' and ')}</b><small>{c.otherSign ? `${c.otherSign} partner` : 'Compare the two charts'}</small></span>
                    </Link>
                  ))}
                </div>
              </>
            ) : null}
          </section>
        ) : null}

        {invite('bottom')}
        </>)}
        {personal?.foot}
        <p className="note">Planet positions from the Swiss Ephemeris. <Link className="tlink" href="/method">How charts are made</Link></p>
        {/* Every removal request is honored (owner 12/30). The address is written out for readers with no mail app set up. */}
        {chartOnly ? <p className="note">Is something wrong here, or is this you? We’ll correct or remove this chart if you ask: <a className="tlink" href={`mailto:librarian@birthchartlibrary.com?subject=${encodeURIComponent(`Correct or remove a chart: ${celeb.name}`)}`}>librarian@birthchartlibrary.com</a></p> : null}
        </div>

        {/* Desktop only: the chart stays in view while the reading scrolls, with one tall ad under it.
            Timed charts: the sky dome, so any planet is one tap away while reading (design review #4,
            12/10: it used to repeat the Big Three and tiles shown above; the section tabs are already
            sticky across the top). Untimed charts have no dome and keep the summary. */}
        <aside className="rail" aria-label="Chart summary">
          <div className="railin">
            <p className="railname">{personal ? personal.title : celeb.name}</p>
            {view.hasTime && view.asc != null ? (
              <div className={`railsky${topSky ? ' held' : ''}`} aria-hidden={topSky || undefined}>
                <SkyDiagram bodies={pBodies} asc={view.asc} mc={view.mc} slug={celeb.slug} uid={`${celeb.slug}-rail`} city={cityShort} name={celeb.name} stellium={!!view.cards.stellium} />
                <p className="skynote">Choose a planet to read about it.</p>
              </div>
            ) : (<>
            <div className="railchips">
              {view.bigThree.map(b => (
                <CardLink key={b.card} card={b.card} className="chip"><Disc disc={b.disc} size={28} iconSize={18} />{b.label}</CardLink>
              ))}
            </div>
            {view.tiles.slice(0, 4).length ? (
              <div className="railtiles">
                {view.tiles.slice(0, 4).map(t => (
                  <CardLink key={t.label} card={t.card} className="tile"><small>{t.label}</small><span>{t.value}</span></CardLink>
                ))}
              </div>
            ) : null}
            </>)}
            <AdSlot label="Ad 5: side rail, 300 by 600" tall off={view.noAds} />
          </div>
        </aside>
      </div>
    </CardSheet>
  )
}

