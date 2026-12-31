import { LIBRARY_SIZE } from '@/lib/count-label'
import type { SearchHit } from '@/lib/search-hit'
import { formatBirthDate } from '@/lib/format-birth'
import type { HouseOverlay } from '@/lib/swisseph/overlays'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Link from 'next/link'
import { Turnstile } from '@marsidev/react-turnstile'
import CityAutocomplete from '@/components/CityAutocomplete'
import { faqSchema, breadcrumbSchema, howToSchema, jsonLd } from '@/lib/schema'
import type { SynastryAspect, RelationshipType } from '@/lib/swisseph/synastry'
import { type SynastryScore } from '@/lib/swisseph/synastry-score'
import type { ShownSigns } from '@/lib/swisseph/compare'
import { safeSessionGet, safeSessionSet, safeSessionRemove } from '@/lib/safe-storage'
import { PENDING_COMPARE_KEY, TAB_COMPARE_KEY, readKept } from '@/lib/kept-chart'
import { track } from '@/lib/track'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import SynastryView, { YOU, type SynSide } from '@/components/redesign/SynastryView'
import { LearnHero, NextLinks } from '@/components/redesign/Learn'
import { plainError } from '@/lib/plain-error'

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!

type Mode = 'manual' | 'library' | 'celebrity'

interface PersonForm {
  name: string
  birthDate: string
  birthTime: string
  birthCity: string
  birthLat: number
  birthLng: number
  slug?: string   // a celebrity
}

interface SavedChart {
  id: string
  label: string
  subjectName: string | null
  birthDate: string
  birthTime: string | null
  birthCity: string
  birthLat: number
  birthLng: number
  isPrimary: boolean
}

type CelebResult = Pick<SearchHit, 'name' | 'slug' | 'href' | 'born' | 'adb'>

const emptyForm = (): PersonForm => ({
  name: '',
  birthDate: '',
  birthTime: '',
  birthCity: '',
  birthLat: 0,
  birthLng: 0,
})

const RELATIONSHIP_TYPES: { value: RelationshipType; label: string }[] = [
  { value: 'romantic',   label: 'Romantic' },
  { value: 'friendship', label: 'Friendship' },
  { value: 'work',       label: 'Work' },
  { value: 'family',     label: 'Family' },
  { value: 'siblings',   label: 'Siblings' },
  { value: 'rivals',     label: 'Rivals' },
]

interface Results {
  timeKnownA?: boolean; timeKnownB?: boolean
  signsA?: ShownSigns; signsB?: ShownSigns
  adbA?: string | null; adbB?: string | null
  chartA: BirthChartData
  chartB: BirthChartData
  aspects: SynastryAspect[]
  overlays?: HouseOverlay[]
  score: SynastryScore
  relationshipType: RelationshipType
}

// ── Sub-components ──────────────────────────────────────────────────────────

const FAQ_ITEMS = [
  {
    question: 'What is synastry?',
    answer: 'Synastry is the astrology of relationships. It compares two birth charts and finds the aspects, or angles, between one person\'s planets and the other\'s. Those aspects describe attraction, friction, communication and room to grow between two people. It\'s for entertainment, so please don\'t make big decisions from it.',
  },
  {
    question: 'What aspects does the synastry calculator look for?',
    answer: 'The calculator checks for the five major aspects between all personal and social planets: conjunction (0°), sextile (60°), square (90°), trine (120°), and opposition (180°). Trines and sextiles tend to bring ease; squares and oppositions bring friction and growth edges. A conjunction depends on the two planets: Venus on Jupiter is easy, Mars on Saturn is not. Which pairs help and which strain follows the traditional rules; the Method page names the source.',
  },
  {
    question: 'Do I need birth time for synastry?',
    answer: 'Birth time improves accuracy, especially for the Moon (which changes sign every two to two and a half days) and the rising sign. But even without exact times, a synastry reading of Sun, Mercury, Venus, Mars, Jupiter, and Saturn placements gives meaningful insight into the relationship dynamic.',
  },
  {
    question: 'What is the most important aspect in synastry?',
    answer: 'Old astrology counts the Sun of one person on the Moon of the other as the surest sign of unity, so Sun and Moon contacts lead. Venus and Mars show attraction, Sun and Venus admiration, Moon and Moon emotional attunement. No single aspect tells the whole story.',
  },
]

// Stage 'compare': celebrity search for one side of the comparison.
function CelebSearch({ onPick }: { onPick: (slug: string) => void }) {
  const [q, setQ] = useState('')
  const [list, setList] = useState<CelebResult[]>([])
  const [busy, setBusy] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(null)
  const search = (v: string) => {
    setQ(v)
    if (timer.current) clearTimeout(timer.current)
    if (v.trim().length < 2) { setList([]); return }
    timer.current = setTimeout(async () => {
      setBusy(true)
      try { const r = await fetch(`/api/search/celebrities?q=${encodeURIComponent(v)}&library=1`); setList(r.ok ? await r.json() : []) } catch { setList([]) } finally { setBusy(false) }
    }, 200)
  }
  return (
    <div className="field">
      <span>Search {LIBRARY_SIZE} people</span>
      <input value={q} onChange={e => search(e.target.value)} placeholder="Type a name" autoComplete="off" />
      {list.length ? (
        <div className="synlist">
          {list.slice(0, 8).map(c => <button key={c.slug} type="button" onClick={() => { onPick(c.slug); setQ(''); setList([]) }}><b>{c.name}</b>{c.born ? <small>born {Number(c.born.slice(0, 4))}</small> : null}</button>)}
        </div>
      ) : q.trim().length >= 2 && !busy ? <p className="hint">Nobody by that name in the library yet.</p> : null}
      {/* The license asks for a link to each person's own record. */}
      {list.some(c => c.href && c.adb) ? <p className="hint">Birth data from Astro-Databank: {list.filter(c => c.href && c.adb).map((c, i) => <span key={c.slug}>{i ? ', ' : ''}<a className="tlink" href={c.adb!} target="_blank" rel="noopener">{c.name}</a></span>)}</p> : null}
    </div>
  )
}

// A finished comparison, held in the tab (and, when Save is pressed without an
// account, waiting for one). Nothing is sent anywhere until it is saved.
interface HeldCompare {
  formA: PersonForm; formB: PersonForm; modeB: Mode
  celebNameB: string | null; celebHasBirthTime: boolean | null
  relationshipType: RelationshipType; results: Results; savedUrl?: string | null
}
const hold = (h: HeldCompare) => safeSessionSet(TAB_COMPARE_KEY, JSON.stringify(h))
function readCompare(key: string): HeldCompare | null {
  const raw = safeSessionGet(key)
  if (!raw) return null
  try {
    const h = JSON.parse(raw) as HeldCompare
    if (h.results?.chartA && h.results.chartB && Array.isArray(h.results.aspects) && h.results.score && h.formA && h.formB) return h
  } catch { /* fall through */ }
  safeSessionRemove(key)
  return null
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function SynastryPage() {
  const router = useRouter()

  const [modeA, setModeA] = useState<Mode>('manual')
  const [modeB, setModeB] = useState<Mode>('manual')
  const [formA, setFormA] = useState<PersonForm>(emptyForm())
  // The reader's own main chart: shown as "You" on the result (display only; a saved comparison keeps the name).
  const [me, setMe] = useState<{ label: string; birthDate: string } | null>(null)
  const [formB, setFormB] = useState<PersonForm>(emptyForm())
  const [selectedA, setSelectedA] = useState<boolean>(false)
  const [selectedB, setSelectedB] = useState<boolean>(false)

  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [userCharts, setUserCharts] = useState<SavedChart[]>([])

  const [celebHasBirthTime, setCelebHasBirthTime] = useState<boolean | null>(null)
  const [celebNameB, setCelebNameB] = useState<string | null>(null)
  const [celebLoading, setCelebLoading] = useState(false)

  const [relationshipType, setRelationshipType] = useState<RelationshipType>('romantic')
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<Results | null>(null)

  const [saving, setSaving] = useState(false)
  const [savedUrl, setSavedUrl] = useState<string | null>(null)
  const [saveBoth, setSaveBoth] = useState(true)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [stillHere, setStillHere] = useState(false) // a comparison from earlier in this tab
  const restored = useRef(false)

  function restore(h: HeldCompare) {
    setFormA(h.formA); setFormB(h.formB); setModeB(h.modeB)
    setSelectedA(true); setSelectedB(true)
    setCelebNameB(h.celebNameB); setCelebHasBirthTime(h.celebHasBirthTime)
    setRelationshipType(h.relationshipType); setResults(h.results); setSavedUrl(h.savedUrl ?? null)
  }

  // A comparison lasts while the tab is open: ?result=1 brings it back after a
  // refresh or Back, and one waiting to be saved saves now that there is an account.
  useEffect(() => {
    if (!router.isReady) return
    const loggedIn = document.cookie.includes('bcl_logged_in=1')
    const waiting = loggedIn ? readCompare(PENDING_COMPARE_KEY) : null
    if (waiting) {
      safeSessionRemove(PENDING_COMPARE_KEY)
      restored.current = true
      restore(waiting)
      saveCompare(waiting, null)
      router.replace({ pathname: router.pathname, query: { result: 1 } }, undefined, { shallow: true, scroll: false })
      return
    }
    const tab = readCompare(TAB_COMPARE_KEY)
    if (tab && router.query.result) { restored.current = true; restore(tab); setStillHere(false) }
    else {
      if (!router.query.result && restored.current) { restored.current = false; setResults(null) }
      setStillHere(!!tab)
    }
  }, [router.isReady, router.query.result]) // eslint-disable-line react-hooks/exhaustive-deps

  // Detect login + load user charts
  useEffect(() => {
    const loggedIn = document.cookie.includes('bcl_logged_in=1')
    setIsLoggedIn(loggedIn)
    if (!loggedIn) {
      // No account, but their own chart is on this device: it goes first.
      const own = readKept()
      if (own && !new URLSearchParams(window.location.search).has('result')) {
        setFormA({ name: 'You', birthDate: own.form.birthDate, birthTime: own.form.birthTime, birthCity: own.form.birthCity, birthLat: own.form.birthLat, birthLng: own.form.birthLng })
        setSelectedA(true)
      }
      return
    }

    fetch('/api/user-charts')
      .then(r => r.ok ? r.json() : [])
      .then((charts: SavedChart[]) => {
        setUserCharts(charts)
        if (restored.current) return // a finished comparison is on screen
        // Person A: the chart the reader came from (?chart=id, from "Compare
        // with someone" on a chart page), else their own chart.
        // From the address itself: router.query is still empty here when the page is opened fresh or refreshed.
        const asked = new URLSearchParams(window.location.search), celebrity = asked.has('celebrity')
        const fromChart = charts.find(c => c.id === asked.get('chart'))
        const mine = charts.find(c => c.isPrimary)
        if (mine && !mine.subjectName) setMe({ label: mine.label, birthDate: mine.birthDate })
        // "Compare" on someone else's chart means with me: me first, them second.
        const them = fromChart && mine && fromChart.id !== mine.id && !celebrity ? fromChart : undefined
        const primary = them ? mine : fromChart ?? mine ?? charts[0]
        if (primary) {
          setFormA({
            name: primary.subjectName || primary.label,
            birthDate: primary.birthDate,
            birthTime: primary.birthTime || '',
            birthCity: primary.birthCity,
            birthLat: primary.birthLat,
            birthLng: primary.birthLng,
          })
          setModeA('library')
          setSelectedA(true)
        }
        // Second person: their saved people first, when there are any. A
        // celebrity link (?celebrity=) keeps its own choice.
        if (!celebrity && charts.length > 1) setModeB('library')
        if (them) {
          setFormB({ name: them.subjectName || them.label, birthDate: them.birthDate, birthTime: them.birthTime || '', birthCity: them.birthCity, birthLat: them.birthLat, birthLng: them.birthLng })
          setSelectedB(true)
        }
      })
  }, [])

  // Celebrity prefill from ?celebrity= query param
  useEffect(() => {
    const slug = router.query.celebrity as string | undefined
    if (!slug) return
    setCelebLoading(true)
    fetch(`/api/celebrity-lookup?slug=${encodeURIComponent(slug)}`)
      .then(async r => { if (r.ok) return r.json(); setError(r.status === 429 ? (await r.json()).error : 'That chart did not load. Try again in a moment.'); return null })
      .then(data => {
        if (!data) return
        setFormB({
          name: data.name,
          birthDate: data.birthDate,
          birthTime: data.birthTime || '',
          birthCity: data.birthCity,
          slug: data.slug, birthLat: data.birthLat,
          birthLng: data.birthLng,
        })
        setCelebNameB(data.name)
        setCelebHasBirthTime(data.hasBirthTime)
        setModeB('celebrity')
        setSelectedB(true)
      })
      .finally(() => setCelebLoading(false))
  }, [router.query.celebrity])

  function makeCityHandler(setter: React.Dispatch<React.SetStateAction<PersonForm>>) {
    return (city: string, lat: number, lng: number) => {
      setter(prev => ({ ...prev, slug: undefined, birthCity: city, birthLat: lat, birthLng: lng }))
    }
  }

  function applyChart(chart: SavedChart, setter: React.Dispatch<React.SetStateAction<PersonForm>>, selectSetter: React.Dispatch<React.SetStateAction<boolean>>) {
    setter({
      name: chart.subjectName || chart.label,
      birthDate: chart.birthDate,
      birthTime: chart.birthTime || '',
      birthCity: chart.birthCity,
      birthLat: chart.birthLat,
      birthLng: chart.birthLng,
    })
    selectSetter(true)
  }

  async function applyCeleb(slug: string, modeSetter: React.Dispatch<React.SetStateAction<Mode>>, setter: React.Dispatch<React.SetStateAction<PersonForm>>, selectSetter: React.Dispatch<React.SetStateAction<boolean>>, isB: boolean) {
    setError(null)
    const res = await fetch(`/api/celebrity-lookup?slug=${encodeURIComponent(slug)}`).catch(() => null)
    const data = await res?.json().catch(() => null)
    if (!res?.ok || !data) { setError(data?.error && res?.status === 429 ? data.error : 'That chart did not load. Try again in a moment.'); return }
    setter({
      name: data.name,
      birthDate: data.birthDate,
      birthTime: data.birthTime || '',
      birthCity: data.birthCity,
      slug: data.slug, birthLat: data.birthLat,
      birthLng: data.birthLng,
    })
    if (isB) {
      setCelebNameB(data.name)
      setCelebHasBirthTime(data.hasBirthTime)
    }
    selectSetter(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!turnstileToken) { setError('Please complete the verification'); return }
    if (!formA.birthLat || !formA.birthLng) { setError('Select a birth city for Person A from the dropdown'); return }
    if (!formB.birthLat || !formB.birthLng) { setError('Select a birth city for Person B from the dropdown'); return }

    setLoading(true)
    setError(null)
    setResults(null)

    try {
      const res = await fetch('/api/synastry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personA: { name: formA.name, birthDate: formA.birthDate, birthTime: formA.birthTime || undefined, birthLat: formA.birthLat, birthLng: formA.birthLng, slug: formA.slug },
          personB: { name: formB.name, birthDate: formB.birthDate, birthTime: formB.birthTime || undefined, birthLat: formB.birthLat, birthLng: formB.birthLng, slug: formB.slug },
          turnstileToken,
          relationshipType,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(plainError(res.status, data.error)); return }
      setResults(data)
      track('chart_made', 'comparison') // owner 12/1: count finished comparisons (funnel review B)
      setStillHere(false)
      setSavedUrl(null)
      safeSessionRemove(PENDING_COMPARE_KEY)
      restored.current = true
      hold({ formA, formB, modeB, celebNameB, celebHasBirthTime, relationshipType, results: data })
      router.replace({ pathname: router.pathname, query: { result: 1 } }, undefined, { shallow: true, scroll: false })
      window.scrollTo(0, 0)
    } catch {
      setError('Network error. Please try again')
    } finally {
      setLoading(false)
    }
  }

  // Sends one comparison to the account. saveB = the second person's chart too.
  async function saveCompare(h: HeldCompare, saveB: object | null) {
    setSaving(true); setSaveError(null)
    try {
      const res = await fetch('/api/synastry-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personA: { name: h.formA.name, birthDate: h.formA.birthDate, birthCity: h.formA.birthCity, slug: h.formA.slug, timeKnown: h.results.timeKnownA ?? !!h.formA.birthTime, lat: h.formA.birthLat, lng: h.formA.birthLng },
          personB: { name: h.formB.name, birthDate: h.formB.birthDate, birthCity: h.formB.birthCity, slug: h.formB.slug, timeKnown: h.results.timeKnownB ?? !!h.formB.birthTime, lat: h.formB.birthLat, lng: h.formB.birthLng },
          saveB,
          chartA: h.results.chartA,
          chartB: h.results.chartB,
          aspects: h.results.aspects,
          score: h.results.score,
          relationshipType: h.relationshipType,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error()
      setSavedUrl(data.url)
      hold({ ...h, savedUrl: data.url })
    } catch {
      setSaveError('That did not save. Try again in a moment.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSave() {
    if (!results) return
    track('save_pressed', 'comparison')
    const h: HeldCompare = { formA, formB, modeB, celebNameB, celebHasBirthTime, relationshipType, results }
    if (!isLoggedIn) {
      // Saved by this page after sign up or sign in.
      safeSessionSet(PENDING_COMPARE_KEY, JSON.stringify(h))
      router.push('/signup?ref=synastry&next=/calculators/synastry')
      return
    }
    await saveCompare(h, saveBoth && modeB === 'manual' && formB.name
      ? { subjectName: formB.name, birthDate: formB.birthDate, birthTime: formB.birthTime || null, birthCity: formB.birthCity, birthLat: formB.birthLat, birthLng: formB.birthLng }
      : null)
  }

  function resetAll() {
    setResults(null)
    setFormA(emptyForm())
    setFormB(emptyForm())
    setSelectedA(false)
    setSelectedB(false)
    setModeA('manual')
    setModeB('manual')
    setCelebNameB(null)
    setCelebHasBirthTime(null)
    setTurnstileToken(null)
    setSavedUrl(null)
    setSaveError(null)
    setStillHere(false)
    restored.current = false
    safeSessionRemove(TAB_COMPARE_KEY)
    safeSessionRemove(PENDING_COMPARE_KEY)
    if (router.query.result) router.replace(router.pathname, undefined, { shallow: true, scroll: false })
  }

  // ── Person panel renderer ──

  const head = (
      <Head>
        <title>Synastry Calculator: Free Birth Chart Compatibility</title>
        <meta name="description" content="Free synastry calculator. Compare two birth charts to reveal relationship aspects, compatibility patterns, and growth edges. No account needed." />
        <link rel="canonical" href="https://birthchartlibrary.com/calculators/synastry" key="canonical" />
        <meta property="og:title" content="Synastry Calculator: Free Birth Chart Compatibility" />
        <meta property="og:description" content="Compare two birth charts to reveal relationship aspects, compatibility patterns, and growth edges. Free, no account needed." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://birthchartlibrary.com/calculators/synastry" />
        <meta property="og:site_name" content="Birth Chart Library" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Synastry Calculator: Free Birth Chart Compatibility" />
        <meta name="twitter:description" content="Compare two birth charts to reveal relationship aspects, compatibility patterns, and growth edges." />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
          { name: 'Home', url: 'https://birthchartlibrary.com' },
          { name: 'Calculators', url: 'https://birthchartlibrary.com/calculators' },
          { name: 'Synastry Calculator', url: 'https://birthchartlibrary.com/calculators/synastry' },
        ])) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(FAQ_ITEMS)) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(howToSchema({
          name: 'How to Run a Synastry (Relationship Compatibility) Reading',
          description: 'Compare two birth charts to see how your planets interact and what the aspects between them reveal about the relationship.',
          totalTime: 'PT3M',
          url: 'https://birthchartlibrary.com/calculators/synastry',
          steps: [
            { name: 'Enter the first person’s birth details', text: 'Provide their name, birth date, exact birth time, and birth city. Accurate time matters because rising sign and houses depend on it.' },
            { name: 'Enter the second person’s birth details', text: 'Provide the same information for the second person. The comparison runs across all 10 planets plus the Ascendant.' },
            { name: 'Generate the synastry chart', text: 'Click Compare Charts to see the cross-chart aspects, the closest connections, and how the elements blend between you.' },
            { name: 'Read the interpretation', text: 'Review the aspect-by-aspect breakdown highlighting strengths, growth edges, and the dominant themes of the partnership.' },
          ],
        })) }} />
      </Head>
  )

  // ── Stage 'compare': the same state and handlers, the redesign layout ──
  const signOf = (c: BirthChartData, id: string) => c.planets.find(p => p.planet === id)?.sign ?? null
  const sideOf = (c: BirthChartData, f: PersonForm, fallback: string, s?: ShownSigns, adb?: string | null): SynSide => ({
    name: me && f.name === me.label && f.birthDate === me.birthDate ? YOU : f.name || fallback,
    ...(s ?? { sun: signOf(c, 'SUN'), moon: signOf(c, 'MOON'), rising: f.birthTime ? c.ascendantSign ?? null : null }),
    city: f.birthCity || null, slug: f.slug, adb,
  })
  const relLabel = RELATIONSHIP_TYPES.find(t => t.value === relationshipType)?.label ?? 'Romantic'
  const sunPair = (() => {
    if (!results) return null
    const s1 = signOf(results.chartA, 'SUN'), s2 = signOf(results.chartB, 'SUN')
    if (!s1 || !s2) return null
    const [x, y] = [s1.toLowerCase(), s2.toLowerCase()].sort()
    return { href: `/compatibility/${x}-and-${y}`, title: `${s1} and ${s2}`, }
  })()

  const panel = (
    side: 'A' | 'B', mode: Mode, setMode: React.Dispatch<React.SetStateAction<Mode>>,
    form: PersonForm, setForm: React.Dispatch<React.SetStateAction<PersonForm>>,
    selected: boolean, setSelected: React.Dispatch<React.SetStateAction<boolean>>,
  ) => {
    const isB = side === 'B'
    const title = isB ? 'Second person' : 'First person'
    const pick = (m: Mode) => { setMode(m); setSelected(false); if (isB && m !== 'celebrity') { setCelebNameB(null); setCelebHasBirthTime(null) } }
    const modes: [Mode, string][] = [['manual', 'Type it in'], ...(isLoggedIn && userCharts.length ? [['library', 'My charts'] as [Mode, string]] : []), ['celebrity', 'A celebrity']]
    const set = (k: keyof PersonForm) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(p => ({ ...p, slug: undefined, [k]: e.target.value }))
    return (
      <fieldset className="synside">
        <legend>{title}</legend>
        <div className={`seg n${modes.length}`} role="radiogroup" aria-label={`How to add the ${title.toLowerCase()}`}>
          {modes.map(([m, l]) => <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => pick(m)}>{l}</button>)}
        </div>
        {selected ? (
          <div className="synsel">
            <span><b>{form.name || title}</b><small>{[form.birthDate && formatBirthDate(form.birthDate), form.birthCity].filter(Boolean).join(', ')}</small></span>
            <button type="button" className="more" onClick={() => { setSelected(false); setForm(emptyForm()); if (isB) { setCelebNameB(null); setCelebHasBirthTime(null) } }}>Change</button>
          </div>
        ) : mode === 'library' ? (
          <div className="synlist">
            {userCharts.map(c => (
              <button key={c.id} type="button" onClick={() => applyChart(c, setForm, setSelected)}><b>{c.subjectName || c.label}</b><small>{formatBirthDate(c.birthDate)}{c.birthCity ? `, ${c.birthCity}` : ''}</small></button>
            ))}
          </div>
        ) : mode === 'celebrity' ? (
          celebLoading && isB ? <p className="hint">Loading the chart…</p> : <CelebSearch onPick={slug => applyCeleb(slug, setMode, setForm, setSelected, isB)} />
        ) : (
          <>
            <label className="field"><span>Name</span><input value={form.name} onChange={set('name')} placeholder={isB ? 'Sam, Mom, a new crush' : 'You, or anyone'} autoComplete="off" /></label>
            <div className="two">
              <label className="field"><span>Birth date</span><input type="date" value={form.birthDate} onChange={set('birthDate')} required /></label>
              <label className="field"><span>Birth time</span><input type="time" value={form.birthTime} onChange={set('birthTime')} /></label>
            </div>
            <p className="hint">The time is optional. Without it the rising sign is left out, and the match is checked across the whole day.</p>
            <div className="field"><span>Birth place</span><CityAutocomplete value={form.birthCity} onChange={makeCityHandler(setForm)} /></div>
          </>
        )}
      </fieldset>
    )
  }

  return (
    <>
      {head}
      <main className="rdp"><div className="lrn">
        {results ? (
          <>
            <SynastryView
              a={sideOf(results.chartA, formA, 'First person', results.signsA, results.adbA)} b={sideOf(results.chartB, formB, 'Second person', results.signsB, results.adbB)}
              score={results.score} aspects={results.aspects} overlays={results.overlays}
              crumbs={[{ label: 'Calculators', href: '/calculators' }, { label: 'Compare two charts', href: '/calculators/synastry' }]}
              kicker={`${relLabel} comparison`}
            >
              {celebHasBirthTime === false ? <p className="synnote">No verified birth time for {celebNameB}, so the rising sign and houses are left out, and only contacts that held all day are listed.</p> : null}
              <div className="mbar">
                {savedUrl ? (
                  <>
                    <div><b>Saved. Anyone with this link can see it:</b><span>{`birthchartlibrary.com${savedUrl}`}</span></div>
                    <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(`https://birthchartlibrary.com${savedUrl}`)}>Copy link</button>
                  </>
                ) : (
                  <>
                    <div>
                      <b>Save this comparison</b>
                      <span>{isLoggedIn ? 'Keep it in your account, with a link you can share.' : 'Here until you close this tab. Save it free to keep it, with a link you can share.'}</span>
                      {saveError ? <span role="alert">{saveError}</span> : null}
                      {isLoggedIn && modeB === 'manual' && formB.name ? (
                        <label className="check"><input type="checkbox" checked={saveBoth} onChange={e => setSaveBoth(e.target.checked)} /><span>Also save {formB.name}’s chart</span></label>
                      ) : null}
                    </div>
                    <button type="button" className="btn" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : isLoggedIn ? 'Save' : 'Save it free'}</button>
                  </>
                )}
              </div>
            </SynastryView>
            <NextLinks id="next" links={[
              ...(sunPair ? [{ href: sunPair.href, title: `${sunPair.title}`, sub: 'The two Sun signs together' }] : []),
              { href: '/love/celebrity-couples', title: 'Famous couples', sub: 'Real couples, scored the same way' },
            ]} />
            <p className="synreset"><button type="button" className="more" onClick={resetAll}>Compare two different charts</button></p>
          </>
        ) : (
          <>
            <LearnHero crumbs={[{ label: 'Calculators', href: '/calculators' }, { label: 'Compare two charts' }]} title="Compare two charts">
              <p>Two birth charts side by side: how well they match, from Rare ease to Takes work, what helps, what strains, and every contact between the two read plainly.{isLoggedIn ? '' : ' Free, no account.'}</p>
            </LearnHero>
            {stillHere ? <p className="hint still">Your last comparison is still open in this tab. <Link className="tlink" href="/calculators/synastry?result=1" shallow>Open it</Link></p> : null}
            <form className="mform synform" onSubmit={handleSubmit}>
              <div className="chips filt" role="group" aria-label="What kind of relationship">
                {RELATIONSHIP_TYPES.map(t => <button key={t.value} type="button" className="chip" aria-pressed={relationshipType === t.value} onClick={() => setRelationshipType(t.value)}>{t.label}</button>)}
              </div>
              <div className="synsides">
                {panel('A', modeA, setModeA, formA, setFormA, selectedA, setSelectedA)}
                {panel('B', modeB, setModeB, formB, setFormB, selectedB, setSelectedB)}
              </div>
              {celebHasBirthTime === false ? <p className="hint">No verified birth time for {celebNameB}: the rising sign and houses are left out, and the match is checked across the whole day.</p> : null}
              {error ? <p className="err" role="alert">{error}</p> : null}
              <div className="ts"><Turnstile siteKey={SITE_KEY} onSuccess={setTurnstileToken} options={{ theme: 'dark' }} /></div>
              <button type="submit" className="btn wide" disabled={loading || !turnstileToken}>{loading ? 'Working out the sky…' : 'Compare the charts'}</button>
            </form>
          </>
        )}
        <section className="lsec" id="about">
          <h2>About comparing charts</h2>
          {FAQ_ITEMS.map((f, i) => <div key={i}><h3>{f.question}</h3><p>{f.answer}</p></div>)}
        </section>
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
