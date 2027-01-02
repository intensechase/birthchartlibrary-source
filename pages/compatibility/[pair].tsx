import { AskNext } from '@/components/redesign/PlanetBirthday'
import { aOrAn } from '@/lib/a-or-an'
import Head from 'next/head'
import Link from 'next/link'
import { GetStaticPaths, GetStaticProps } from 'next'
import { SIGN_ORDER, getPairSlug, getElementCombo, getModalityCombo, ELEMENT_SCORE } from '@/lib/interpretations/compatibility-helpers'
import type { PairData } from '@/lib/content/compat'
import { SIGNS } from '@/lib/interpretations/signs'

type ElementData = { nature: string; score: number; description: string; communication: string; loveStyle: string }
type ModalityData = { dynamic: string; tension: string }
import { SIGN_SYMBOLS } from '@/lib/zodiac-colors'
import { breadcrumbSchema, faqSchema, jsonLd } from '@/lib/schema'
import { compatTier, tierLabel, TIER_TEXT } from '@/lib/tier'
import { loveLive } from '@/lib/retired-love'
import { getCouples, type CoupleRow } from '@/lib/couples'
import { getServedCelebritySlugs } from '@/lib/celebrities'
import { GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
import type { VDisc } from '@/lib/redesign/celeb-view'
import { Disc } from '@/components/redesign/Disc'
import { Facts, Fold, LearnHero, NextLinks, Prose, TileGrid } from '@/components/redesign/Learn'
import { ogTopic } from '@/lib/share/og-url'

// ─── Shared ───────────────────────────────────────────────────────────────────

// Tier list rating (S best); one scale with the pair page and couples page.
const scoreLabel = tierLabel

// ─── Hub types ────────────────────────────────────────────────────────────────

const SIGN_IN_LOVE: Record<string, { brings: string; needs: string; tip: string }> = {
  Aries:       { brings: 'passion, directness, and the thrill of pursuit', needs: 'independence, excitement, and a partner who can hold their own', tip: 'The signs that go the distance with Aries either match that energy without being overwhelmed, or offer the grounding Aries doesn\'t know it needs.' },
  Taurus:      { brings: 'loyalty, sensuality, and a love that deepens with time', needs: 'stability, physical connection, and a partner who means what they say', tip: 'Taurus thrives with signs who appreciate consistency and build something real, not signs who mistake their steadiness for complacency.' },
  Gemini:      { brings: 'wit, adaptability, and a mind that never stops exploring', needs: 'intellectual stimulation, variety, and space to evolve', tip: 'The best matches for Gemini are signs who can keep up, or who offer a center of gravity Gemini actually wants to come back to.' },
  Cancer:      { brings: 'deep emotional attunement, loyalty, and a love that feels like home', needs: 'security, emotional reciprocity, and a partner who shows up', tip: 'Cancer does best with signs who honor emotional depth instead of calling it "too much." The right match makes Cancer feel safe enough to stop guarding their heart.' },
  Leo:         { brings: 'warmth, generosity, and a love that makes their partner feel like the only person in the room', needs: 'genuine admiration, loyalty, and a partner who celebrates them', tip: 'Leo needs a partner secure enough to let them shine, and who shines in return. Insecurity brings out Leo\'s worst behavior; genuine appreciation brings out their best.' },
  Virgo:       { brings: 'devotion, attentiveness, and a love expressed through acts of care', needs: 'respect for their standards, emotional reliability, and space to be imperfect', tip: 'Virgo\'s best matches are those who see the love behind the criticism and offer the warmth that softens Virgo\'s tendency toward self-criticism.' },
  Libra:       { brings: 'charm, fairness, and a genuine commitment to making the relationship beautiful', needs: 'harmony, intellectual connection, and a partner who makes decisions with them', tip: 'Libra does best with signs who can hold the tension of a real disagreement without Libra having to disappear from conflict entirely.' },
  Scorpio:     { brings: 'intensity, unwavering loyalty, and a love that transforms both people', needs: 'trust, emotional honesty, and a partner who can handle real depth without flinching', tip: 'Scorpio\'s best matches understand that the intensity is the love, not a red flag. Signs who run from depth will always disappoint Scorpio.' },
  Sagittarius: { brings: 'adventure, honesty, and a love that expands both people\'s world', needs: 'freedom, philosophical alignment, and a partner who is genuinely curious about life', tip: 'Sagittarius thrives with signs who want to grow together, not signs who try to contain them. The right match is a fellow adventurer, not a warden.' },
  Capricorn:   { brings: 'commitment, stability, and a love that builds something real over time', needs: 'ambition, reliability, and a partner who respects what they\'re building', tip: 'Capricorn opens slowly but loves for keeps. The best matches are patient enough to earn that trust and grounded enough to meet Capricorn in their world.' },
  Aquarius:    { brings: 'originality, intellectual depth, and a love that never loses its sense of possibility', needs: 'freedom, mental connection, and a partner who sees them as an individual first', tip: 'Aquarius does best with signs who value ideas and independence, and who understand that emotional distance doesn\'t mean an absence of love.' },
  Pisces:      { brings: 'empathy, romantic imagination, and a love that makes their partner feel truly seen', needs: 'gentleness, emotional safety, and a partner who grounds without controlling', tip: 'Pisces thrives with signs who can hold space for deep feeling without taking advantage of Pisces\' openness. The right match is a soft landing, not another wound.' },
}

interface HubCouple {
  name: string; slug: string; partner_name: string; partner_slug: string; status: string
}

interface PairingRow {
  partner: string; summary: string; score: number; scoreLabel: string; slug: string
}

// ─── Pair types ───────────────────────────────────────────────────────────────

interface CelebCouple {
  name1: string; slug1: string; sign1: string
  name2: string; slug2: string; sign2: string
  status: string; notes: string
}

// Only couples where both people have a page (docs/TEMPLATE-CELEB-REMOVAL-PLAN.md).
async function servedCouples(): Promise<CoupleRow[]> {
  const served = await getServedCelebritySlugs()
  return (await getCouples()).filter(c => served.has(c.slug1) && served.has(c.slug2))
}

async function loadPairCouples(sign1: string, sign2: string): Promise<CelebCouple[]> {
  return (await servedCouples()).flatMap(c => {
    const { sign1: a, sign2: b } = c
    if (!a || !b || !((a === sign1 && b === sign2) || (a === sign2 && b === sign1))) return []
    return [{ ...c, sign1: a, sign2: b }]
  })
}

async function loadHubCouples(sign: string): Promise<HubCouple[]> {
  return (await servedCouples()).filter(c => c.sign1 === sign || c.sign2 === sign).slice(0, 6).map(c => {
    const first = c.sign1 === sign
    return { name: first ? c.name1 : c.name2, slug: first ? c.slug1 : c.slug2, partner_name: first ? c.name2 : c.name1, partner_slug: first ? c.slug2 : c.slug1, status: c.status }
  })
}

// ─── Combined props ────────────────────────────────────────────────────────────

type Props =
  | { mode: 'hub'; sign: string; pairings: PairingRow[]; hubCouples: HubCouple[]; topMatches: string[]; challengingMatches: string[] }
  | {
      mode: 'pair'
      sign1: string
      sign2: string
      slug: string
      isSame: boolean
      couples: CelebCouple[]
      pairKey: string
      pairData: PairData
      elemData: ElementData | null
      modData: ModalityData | null
    }

// ─── Static generation ────────────────────────────────────────────────────────

export const getStaticPaths: GetStaticPaths = async () => {
  const paths: { params: { pair: string } }[] = []
  // Hub paths: /compatibility/scorpio
  SIGN_ORDER.forEach(s => paths.push({ params: { pair: s.toLowerCase() } }))
  // Pair paths: /compatibility/scorpio-and-libra
  for (let i = 0; i < SIGN_ORDER.length; i++) {
    for (let j = i; j < SIGN_ORDER.length; j++) {
      paths.push({ params: { pair: getPairSlug(SIGN_ORDER[i], SIGN_ORDER[j]) } })
    }
  }
  return { paths, fallback: false }
}

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  // Texts from the database since 12/11 (lib/content/compat.ts); dynamic import keeps the server reader out of
  // the client bundle.
  const { compatTexts } = await import('@/lib/content/compat')
  const tx = await compatTexts()

  const pair = params?.pair as string

  // Hub route: single sign name
  const singleSign = SIGN_ORDER.find(s => s.toLowerCase() === pair)
  if (singleSign) {
    const signInfo = SIGNS[singleSign]
    if (!signInfo) return { notFound: true }

    const pairings: PairingRow[] = SIGN_ORDER.map(partner => {
      const i = SIGN_ORDER.indexOf(singleSign as typeof SIGN_ORDER[number])
      const j = SIGN_ORDER.indexOf(partner as typeof SIGN_ORDER[number])
      const key = i <= j ? `${singleSign}+${partner}` : `${partner}+${singleSign}`
      const pairData = tx.pair(key)
      const partnerInfo = SIGNS[partner]
      const elemCombo = getElementCombo(signInfo.element, partnerInfo?.element ?? 'Fire')
      const score = ELEMENT_SCORE[elemCombo] ?? 50
      return { partner, summary: pairData.summary, score, scoreLabel: scoreLabel(score), slug: getPairSlug(singleSign, partner) }
    }).sort((a, b) => b.score - a.score)

    // All the easy matches (owner 12/13: a cap of 4 dropped a fellow fire sign for no reason).
    const topMatches = pairings.filter(p => p.score >= 70 && p.partner !== singleSign).map(p => p.partner)
    const challengingMatches = pairings.filter(p => p.score < 55 && p.partner !== singleSign).slice(-3).map(p => p.partner)
    const hubCouples = await loadHubCouples(singleSign)

    return { props: { mode: 'hub', sign: singleSign, pairings, hubCouples, topMatches, challengingMatches }, revalidate: 2592000 }
  }

  // Pair route: sign-and-sign
  const match = pair.match(/^([a-z]+)-and-([a-z]+)$/)
  if (!match) return { notFound: true }

  const sign1 = match[1].charAt(0).toUpperCase() + match[1].slice(1)
  const sign2 = match[2].charAt(0).toUpperCase() + match[2].slice(1)
  if (!SIGN_ORDER.includes(sign1 as typeof SIGN_ORDER[number]) || !SIGN_ORDER.includes(sign2 as typeof SIGN_ORDER[number])) return { notFound: true }

  const info1 = SIGNS[sign1]
  const info2 = SIGNS[sign2]
  if (!info1 || !info2) return { notFound: true }

  const pairKey = SIGN_ORDER.indexOf(sign1 as typeof SIGN_ORDER[number]) <= SIGN_ORDER.indexOf(sign2 as typeof SIGN_ORDER[number])
    ? `${sign1}+${sign2}` : `${sign2}+${sign1}`
  const pairData = tx.pair(pairKey)

  const elemCombo = getElementCombo(info1.element, info2.element)
  const modCombo = getModalityCombo(info1.modality, info2.modality)

  return {
    props: {
      mode: 'pair',
      sign1,
      sign2,
      slug: pair,
      isSame: sign1 === sign2,
      couples: await loadPairCouples(sign1, sign2),
      pairKey,
      pairData,
      elemData: tx.element(elemCombo),
      modData: tx.modality(modCombo),
    },
    revalidate: 604800,
  }
}

// ─── Hub view ─────────────────────────────────────────────────────────────────

function HubPage({ sign, pairings, hubCouples, topMatches, challengingMatches }: Extract<Props, { mode: 'hub' }>) {
  const signInfo = SIGNS[sign]!
  const inLove = SIGN_IN_LOVE[sign]!
  const canonicalUrl = `https://birthchartlibrary.com/compatibility/${sign.toLowerCase()}`
  // Bing 12/2: rank ~8 but few clicks on "capricorn horoscope compatibility", "who is
  // capricorn most compatible with". The description now gives the answer itself.
  const and = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`
  const title = `${sign} Compatibility: Best and Worst Matches, Ranked`
  const description = `${topMatches.length ? `${sign}'s best matches: ${and(topMatches)}. ` : ''}${challengingMatches.length ? `Hardest: ${and(challengingMatches)}. ` : ''}All 12 signs ranked by how the elements mix${hubCouples.length ? `, with famous ${sign} couples` : ''}.`

  const self = pairings.find(p => p.partner === sign)
  const hardest = pairings.filter(p => p.partner !== sign && challengingMatches.includes(p.partner)).sort((x, y) => x.score - y.score)[0]
  const faqs = [
    { question: `Who is ${sign} most compatible with?`, answer: `${sign}'s best matches are typically ${and(topMatches)}. ${inLove.tip}` },
    // Owner 12/13: these two answers were one template on all 12 hubs; they now quote this sign's own pairing texts.
    { question: `Who is ${sign} least compatible with?`, answer: `${sign} tends to face the most friction with ${and(challengingMatches)}. ${hardest ? `${sign} and ${hardest.partner}, in short: ${hardest.summary}` : ''}`.trim() },
    { question: `What does ${sign} need in a relationship?`, answer: `${sign} needs ${inLove.needs}. They bring ${inLove.brings} to any partnership.` },
    ...(self ? [{ question: `Is ${sign} compatible with ${sign}?`, answer: `${self.summary} Rated ${self.scoreLabel.toLowerCase()} by how the elements mix; the full pairing page has the details.` }] : []),
  ]

  return (
    <>
      <Head>
        <title>{`${title} | Birth Chart Library`}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} key="canonical" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="article" />
        <meta property="og:image" key="og:image" content={ogTopic(`compat/${sign.toLowerCase()}`)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([{ name: 'Home', url: 'https://birthchartlibrary.com' }, { name: 'Compatibility', url: 'https://birthchartlibrary.com/compatibility' }, { name: `${sign} Compatibility`, url: canonicalUrl }])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faqs)) }} />

      <RdHub mode="hub" sign={sign} pairings={pairings} hubCouples={hubCouples} topMatches={topMatches} challengingMatches={challengingMatches} faqs={faqs} />
    </>
  )
}

// ─── Pair → love article lookup ──────────────────────────────────────────────

const PAIR_LOVE_ARTICLES: Partial<Record<string, { slug: string; label: string }[]>> = {
  'Gemini+Virgo':          [{ slug: 'zendaya-and-tom-holland', label: 'Zendaya & Tom Holland' }, { slug: 'paul-mccartney-and-linda-mccartney', label: 'Paul McCartney & Linda McCartney' }, { slug: 'idris-elba-and-sabrina-dhowre', label: 'Idris Elba & Sabrina Dhowre' }],
  'Virgo+Sagittarius':     [{ slug: 'beyonce-and-jay-z', label: 'Beyoncé & Jay-Z' }],
  'Sagittarius+Aquarius':  [{ slug: 'jennifer-aniston-and-brad-pitt', label: 'Jennifer Aniston & Brad Pitt' }],
  'Libra+Capricorn':       [{ slug: 'kim-kardashian-and-lewis-hamilton', label: 'Kim Kardashian & Lewis Hamilton' }],
  'Cancer+Scorpio':        [
    { slug: 'kendall-jenner-and-jacob-elordi',    label: 'Kendall Jenner & Jacob Elordi' },
    { slug: 'princess-diana-and-prince-charles',  label: 'Princess Diana & Prince Charles' },
    { slug: 'maya-hawke-and-christian-lee-hutson', label: 'Maya Hawke & Christian Lee Hutson' },
    { slug: 'tom-hanks-and-rita-wilson', label: 'Tom Hanks & Rita Wilson' },
  ],
  'Scorpio+Pisces':        [{ slug: 'goldie-hawn-and-kurt-russell', label: 'Goldie Hawn & Kurt Russell' }, { slug: 'ryan-gosling-and-eva-mendes', label: 'Ryan Gosling & Eva Mendes' }, { slug: 'elizabeth-taylor-and-richard-burton', label: 'Elizabeth Taylor & Richard Burton' }],
  'Leo+Capricorn':         [{ slug: 'barack-and-michelle-obama', label: 'Barack & Michelle Obama' }, { slug: 'kylie-jenner-and-timothee-chalamet', label: 'Kylie Jenner & Timothée Chalamet' }],
  'Cancer+Leo':            [{ slug: 'tom-brady-and-gisele-bundchen', label: 'Tom Brady & Gisele Bündchen' }, { slug: 'aja-wilson-and-bam-adebayo', label: 'A\'ja Wilson & Bam Adebayo' }, { slug: 'kevin-hart-and-eniko-hart', label: 'Kevin & Eniko Hart' }],
  'Gemini+Sagittarius':    [
    { slug: 'brad-pitt-and-angelina-jolie',   label: 'Brad Pitt & Angelina Jolie' },
    { slug: 'marilyn-monroe-and-joe-dimaggio', label: 'Marilyn Monroe & Joe DiMaggio' },
    { slug: 'chris-pratt-and-katherine-schwarzenegger', label: 'Chris Pratt & Katherine Schwarzenegger' },
  ],
  'Virgo+Scorpio':         [{ slug: 'blake-lively-and-ryan-reynolds', label: 'Blake Lively & Ryan Reynolds' }],
  'Cancer+Capricorn':      [
    { slug: 'dolly-parton-and-carl-dean',       label: 'Dolly Parton & Carl Dean' },
    { slug: 'kate-and-prince-william',           label: 'Kate & Prince William' },
    { slug: 'kristen-bell-and-dax-shepard',      label: 'Kristen Bell & Dax Shepard' },
  ],
  'Leo+Leo':               [{ slug: 'jennifer-lopez-and-ben-affleck', label: 'Jennifer Lopez & Ben Affleck' }],
  'Libra+Pisces':          [
    { slug: 'rihanna-and-asap-rocky',         label: 'Rihanna & ASAP Rocky' },
    { slug: 'emily-blunt-and-john-krasinski',  label: 'Emily Blunt & John Krasinski' },
    { slug: 'chris-martin-and-dakota-johnson', label: 'Chris Martin & Dakota Johnson' },
    { slug: 'gwyneth-paltrow-and-brad-falchuk', label: 'Gwyneth Paltrow & Brad Falchuk' },
  ],
  'Virgo+Virgo':           [{ slug: 'patrick-and-brittany-mahomes',   label: 'Patrick & Brittany Mahomes' }],
  'Taurus+Taurus':         [{ slug: 'megan-fox-and-machine-gun-kelly', label: 'Megan Fox & MGK' }],
  'Aries+Taurus':          [{ slug: 'david-and-victoria-beckham', label: 'David & Victoria Beckham' }, { slug: 'spencer-tracy-and-katharine-hepburn', label: 'Spencer Tracy & Katharine Hepburn' }],
  'Aries+Scorpio':         [{ slug: 'kourtney-kardashian-and-travis-barker', label: 'Kourtney Kardashian & Travis Barker' }, { slug: 'elton-john-and-david-furnish', label: 'Elton John & David Furnish' }, { slug: 'chip-and-joanna-gaines', label: 'Chip & Joanna Gaines' }],
  'Leo+Virgo':             [{ slug: 'prince-harry-and-meghan-markle',  label: 'Prince Harry & Meghan Markle' }],
  'Virgo+Libra':           [{ slug: 'will-smith-and-jada-pinkett-smith', label: 'Will Smith & Jada Pinkett Smith' }],
  'Cancer+Virgo':          [{ slug: 'priyanka-chopra-and-nick-jonas', label: 'Priyanka Chopra & Nick Jonas' }, { slug: 'pink-and-carey-hart', label: 'Pink & Carey Hart' }],
  'Scorpio+Capricorn':     [{ slug: 'katy-perry-and-orlando-bloom', label: 'Katy Perry & Orlando Bloom' }, { slug: 'dwyane-wade-and-gabrielle-union', label: 'Dwyane Wade & Gabrielle Union' }],
  'Sagittarius+Capricorn': [
    { slug: 'chrissy-teigen-and-john-legend',  label: 'Chrissy Teigen & John Legend' },
    { slug: 'miley-cyrus-and-liam-hemsworth',  label: 'Miley Cyrus & Liam Hemsworth' },
  ],
  'Cancer+Pisces':         [
    { slug: 'johnny-cash-and-june-carter-cash',   label: 'Johnny Cash & June Carter Cash' },
    { slug: 'lionel-messi-and-antonela-roccuzzo', label: 'Lionel Messi & Antonela Roccuzzo' },
    { slug: 'kurt-cobain-and-courtney-love',       label: 'Kurt Cobain & Courtney Love' },
    { slug: 'selena-gomez-and-benny-blanco', label: 'Selena Gomez & Benny Blanco' },
  ],
  'Taurus+Sagittarius':    [{ slug: 'adele-and-rich-paul',             label: 'Adele & Rich Paul' }],
  'Gemini+Libra':          [
    { slug: 'marilyn-monroe-and-arthur-miller',     label: 'Marilyn Monroe & Arthur Miller' },
    { slug: 'kim-kardashian-and-kanye-west',         label: 'Kim Kardashian & Kanye West' },
    { slug: 'blake-shelton-and-gwen-stefani',       label: 'Blake Shelton & Gwen Stefani' },
  ],
  'Libra+Aquarius':        [{ slug: 'john-lennon-and-yoko-ono',        label: 'John Lennon & Yoko Ono' }],
  'Gemini+Capricorn':      [
    { slug: 'elvis-and-priscilla-presley',           label: 'Elvis & Priscilla Presley' },
    { slug: 'kanye-west-and-bianca-censori',        label: 'Kanye West & Bianca Censori' },
  ],
  'Gemini+Leo':            [{ slug: 'jfk-and-jackie-kennedy',          label: 'JFK & Jackie Kennedy' }],
  'Taurus+Aquarius':       [
    { slug: 'sonny-and-cher',                        label: 'Sonny & Cher' },
    { slug: 'george-and-amal-clooney',               label: 'George & Amal Clooney' },
  ],
  'Aquarius+Pisces':       [
    { slug: 'paul-newman-and-joanne-woodward',       label: 'Paul Newman & Joanne Woodward' },
    { slug: 'harry-styles-and-olivia-wilde',         label: 'Harry Styles & Olivia Wilde' },
    { slug: 'justin-timberlake-and-jessica-biel',   label: 'Justin Timberlake & Jessica Biel' },
  ],
  'Virgo+Capricorn':       [
    { slug: 'humphrey-bogart-and-lauren-bacall',    label: 'Humphrey Bogart & Lauren Bacall' },
    { slug: 'lebron-and-savannah-james',             label: 'LeBron & Savannah James' },
  ],
  'Taurus+Capricorn':      [
    { slug: 'gigi-hadid-and-zayn-malik',             label: 'Gigi Hadid & Zayn Malik' },
    { slug: 'martin-luther-king-and-coretta-scott-king', label: 'MLK & Coretta Scott King' },
    { slug: 'tina-fey-and-jeff-richmond', label: 'Tina Fey & Jeff Richmond' },
  ],
  'Sagittarius+Pisces':    [{ slug: 'justin-and-hailey-bieber',        label: 'Justin & Hailey Bieber' }],
  'Gemini+Scorpio':        [{ slug: 'nicole-kidman-and-keith-urban',    label: 'Nicole Kidman & Keith Urban' }],
  'Leo+Pisces':            [
    { slug: 'joe-jonas-and-sophie-turner',           label: 'Joe Jonas & Sophie Turner' },
    { slug: 'shawn-mendes-and-camila-cabello',       label: 'Shawn Mendes & Camila Cabello' },
    { slug: 'lucille-ball-and-desi-arnaz',           label: 'Lucille Ball & Desi Arnaz' },
  ],
  'Taurus+Libra':          [{ slug: 'serena-williams-and-alexis-ohanian', label: 'Serena Williams & Alexis Ohanian' }, { slug: 'sabrina-carpenter-and-barry-keoghan', label: 'Sabrina Carpenter & Barry Keoghan' }],
  'Aquarius+Aquarius':     [
    { slug: 'cristiano-ronaldo-and-georgina-rodriguez', label: 'Cristiano Ronaldo & Georgina Rodríguez' },
    { slug: 'ellen-degeners-and-portia-de-rossi',   label: 'Ellen DeGeneres & Portia de Rossi' },
  ],
  'Leo+Aquarius':          [{ slug: 'mila-kunis-and-ashton-kutcher',    label: 'Mila Kunis & Ashton Kutcher' }],
  'Cancer+Aquarius':       [{ slug: 'ronald-reagan-and-nancy-reagan',   label: 'Ronald Reagan & Nancy Reagan' }],
  'Leo+Scorpio':           [{ slug: 'bill-clinton-and-hillary-clinton', label: 'Bill Clinton & Hillary Clinton' }, { slug: 'madeleine-petsch-and-tyga', label: 'Madelaine Petsch & Tyga' }],
  'Leo+Libra':             [{ slug: 'jimmy-carter-and-rosalynn-carter',  label: 'Jimmy Carter & Rosalynn Carter' }],
  'Aries+Leo':             [{ slug: 'roger-federer-and-mirka-federer',   label: 'Roger Federer & Mirka Federer' }],
  'Aries+Libra':           [
    { slug: 'elton-john-and-david-furnish',          label: 'Elton John & David Furnish' },
  ],
  'Virgo+Aquarius':        [{ slug: 'garth-brooks-and-trisha-yearwood', label: 'Garth Brooks & Trisha Yearwood' }, { slug: 'kaia-gerber-and-lewis-pullman', label: 'Kaia Gerber & Lewis Pullman' }],
  'Taurus+Virgo':          [{ slug: 'faith-hill-and-tim-mcgraw',         label: 'Faith Hill & Tim McGraw' }],
  'Taurus+Pisces':         [{ slug: 'penelope-cruz-and-javier-bardem',   label: 'Penélope Cruz & Javier Bardem' }],
  'Libra+Scorpio':         [{ slug: 'kim-kardashian-and-pete-davidson',  label: 'Kim Kardashian & Pete Davidson' }],
  'Libra+Sagittarius':     [{ slug: 'cardi-b-and-offset',               label: 'Cardi B & Offset' }, { slug: 'taylor-swift-and-travis-kelce', label: 'Taylor Swift & Travis Kelce' }],
  'Gemini+Gemini':         [{ slug: 'venus-williams-and-andrea-preti',  label: 'Venus Williams & Andrea Preti' }],
  'Gemini+Cancer':         [{ slug: 'ariana-grande-and-ethan-slater', label: 'Ariana Grande & Ethan Slater' }, { slug: 'rafael-nadal-and-xisca-perello', label: 'Rafael Nadal & Xisca Perelló' }],
  'Aries+Pisces':          [{ slug: 'steph-and-ayesha-curry', label: 'Steph & Ayesha Curry' }],
  'Scorpio+Aquarius':      [{ slug: 'julia-roberts-and-danny-moder', label: 'Julia Roberts & Danny Moder' }],
  'Aries+Aries':           [{ slug: 'sarah-jessica-parker-and-matthew-broderick', label: 'Sarah Jessica Parker & Matthew Broderick' }],
  'Gemini+Pisces':         [{ slug: 'zoe-saldana-and-marco-perego', label: 'Zoë Saldaña & Marco Perego' }],
}

// ─── Pair view ────────────────────────────────────────────────────────────────

function ordinalScore(score: number): { label: string; color: string } {
  return { label: tierLabel(score), color: TIER_TEXT[compatTier(score)] }
}

function PairPage({ sign1, sign2, slug, isSame, couples, pairKey, pairData, elemData, modData }: Extract<Props, { mode: 'pair' }>) {
  const info1 = SIGNS[sign1]
  const info2 = SIGNS[sign2]
  if (!info1 || !info2) return null

  const canonicalUrl = `https://birthchartlibrary.com/compatibility/${slug}`

  const title = isSame ? `${sign1} and ${sign2} Compatibility: When Two ${sign1}s Unite` : `${sign1} and ${sign2} Compatibility: Love, Communication & Growth`
  const description = isSame
    ? `Two ${sign1}s in love: what double ${info1.element} energy produces — strengths, shared blind spots, and famous ${sign1} couples.`
    : `Are ${sign1} and ${sign2} compatible? ${info1.element} meets ${info2.element}. How the pair works, where it rubs, and famous ${sign1} and ${sign2} couples.`

  const faqItems = [
    { question: `Are ${sign1} and ${sign2} compatible?`, answer: pairData.summary + (elemData ? ` From an elemental perspective, ${info1.element} and ${info2.element} ${elemData.nature === 'explosive' || elemData.nature === 'electric' ? 'create a naturally energizing dynamic' : elemData.nature === 'nurturing' || elemData.nature === 'stable' ? 'form one of the more naturally compatible pairings' : 'bring contrasting energies that require understanding'}.` : '') },
    { question: `What are the strengths of ${aOrAn(sign1)}–${sign2} relationship?`, answer: pairData.strengths.join(' ') },
    { question: `What are the challenges for ${sign1} and ${sign2}?`, answer: pairData.challenges.join(' ') + ` The key growth edge: ${pairData.tip}` },
    ...(elemData ? [{ question: `How do ${info1.element} and ${info2.element} signs communicate?`, answer: elemData.communication }] : []),
  ]

  return (
    <>
      <Head>
        <title>{`${title} | Birth Chart Library`}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} key="canonical" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="article" />
        <meta property="og:image" key="og:image" content={ogTopic(`compat/${sign1.toLowerCase()}-and-${sign2.toLowerCase()}`)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([{ name: 'Home', url: 'https://birthchartlibrary.com' }, { name: 'Compatibility', url: 'https://birthchartlibrary.com/compatibility' }, { name: `${sign1} Compatibility`, url: `https://birthchartlibrary.com/compatibility/${sign1.toLowerCase()}` }, { name: `${sign1} & ${sign2}`, url: canonicalUrl }])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faqItems)) }} />
      <RdPair mode="pair" sign1={sign1} sign2={sign2} slug={slug} isSame={isSame} couples={couples} pairKey={pairKey} pairData={pairData} elemData={elemData} modData={modData} />
    </>
  )
}

// ─── Redesign views (stage 'hubs'): built from the shared learn pieces ────────

const signDisc = (s: string): VDisc => ({ color: GROUP_COLOR[SIGNS[s]?.element ?? 'Fire'], icon: signIcon(s) })
// How far apart the two signs sit on the wheel, named as the aspect it makes.
const ANGLE = ['Same sign', 'Neighbors', 'Sextile', 'Square', 'Trine', 'Quincunx', 'Opposite signs']
function signAngle(a: string, b: string): string {
  const d = Math.abs(SIGN_ORDER.indexOf(a as typeof SIGN_ORDER[number]) - SIGN_ORDER.indexOf(b as typeof SIGN_ORDER[number]))
  return ANGLE[Math.min(d, 12 - d)]
}
// Couple notes in the CSV use year ranges (2019-present, 1996-2016); say them in words.
const noteText = (t: string) => t.replace(/(\d{4})-present/g, 'since $1').replace(/(\d{4})-separated/g, '$1, separated').replace(/(\d{4})-(\d{4})/g, '$1 to $2')
const both = (a: string, b: string, noun: string) => (a === b ? `Two ${a} ${noun}` : `${a} meets ${b}`)

function RdHub({ sign, pairings, hubCouples, topMatches, challengingMatches, faqs }: Extract<Props, { mode: 'hub' }> & { faqs: { question: string; answer: string }[] }) {
  const info = SIGNS[sign]!
  const inLove = SIGN_IN_LOVE[sign]!
  const lower = sign.toLowerCase()
  return (
    <main className="rdp"><div className="lrn">
      <LearnHero crumbs={[{ label: 'Compatibility', href: '/compatibility' }, { label: sign }]} disc={signDisc(sign)} kicker="Sign compatibility" title={`${sign} compatibility`}>
        <p>{sign} brings {inLove.brings}. In love, {sign} needs {inLove.needs}.</p>
      </LearnHero>

      <Facts items={[
        { label: 'Element', value: info.element },
        { label: 'Modality', value: info.modality },
        { label: 'Ruled by', value: info.ruledBy.replace(' (traditional), ', ' and ').replace(' (modern)', '') },
        { label: 'Best with', value: topMatches.join(', ') },
        { label: 'Harder with', value: challengingMatches.join(', ') },
        { label: 'Sign profile', value: sign, href: `/zodiac-signs/${lower}` },
      ]} />

      <Prose title="What makes it work" text={inLove.tip} />

      <section className="lsec">
        <h2>{sign} with every sign</h2>
        <p className="lede">Ranked by how well the elements mix. Choose a sign to read the pairing.</p>
        <ol className="rank">
          {pairings.map(p => (
            <li key={p.partner}>
              <Link href={`/compatibility/${p.slug}`}>
                <Disc disc={signDisc(p.partner)} size={40} iconSize={22} />
                <span className="rt"><b>{sign} and {p.partner}</b><small>{p.summary}</small></span>
                <span className="rs"><em>{p.scoreLabel}</em><i aria-hidden="true"><i style={{ width: `${p.score}%` }} /></i></span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <NextLinks
        title={`Famous ${sign} couples`}
        lede="Choose a couple to compare their full charts."
        links={hubCouples.map(c => ({ href: `/celebrity-birth-charts/compare/${c.slug}-vs-${c.partner_slug}`, title: `${c.name} and ${c.partner_name}`, sub: c.status === 'current' ? 'Together' : 'Past' }))}
      />

      <section className="lsec">
        <h2>Common questions</h2>
        {faqs.map(f => <Fold key={f.question} title={f.question}><p>{f.answer}</p></Fold>)}
      </section>

      <NextLinks links={[
        { href: '/calculators/synastry', title: 'Compare two full charts', sub: 'Sun signs are only the start. Synastry compares every planet.' },
        { href: `/zodiac-signs/${lower}`, title: `${sign}, the whole sign`, sub: `Everything about ${sign}, beyond love.` },
        { href: '/birth-chart?ref=compat-hub', title: 'Your free birth chart', sub: 'Your Moon, Venus and rising sign shape how you love, too.' },
        { href: '/compatibility', title: 'All 78 pairings', sub: 'Every sign with every sign.' },
      ]} />
    </div></main>
  )
}

function RdPair({ sign1, sign2, isSame, couples, pairKey, pairData, elemData, modData }: Extract<Props, { mode: 'pair' }>) {
  const info1 = SIGNS[sign1]!
  const info2 = SIGNS[sign2]!
  const match = ordinalScore(elemData?.score ?? 50).label
  const others = (a: string, skip: string) => SIGN_ORDER.filter(s => s !== skip).map(s => ({
    href: `/compatibility/${getPairSlug(a, s)}`, label: s, sub: SIGNS[s]?.element, dot: GROUP_COLOR[SIGNS[s]?.element ?? 'Fire'],
  }))
  // One list of couples: a couple we wrote about links to that article, the rest
  // to the side by side chart comparison; articles with no CSV couple come last.
  const articles = (PAIR_LOVE_ARTICLES[pairKey] ?? []).filter(a => loveLive(a.slug))
  const used = new Set<string>()
  const coupleLinks = couples.map(c => {
    const a = articles.find(x => x.slug.includes(c.slug1) || x.slug.includes(c.slug2))
    if (a) used.add(a.slug)
    const sub = [c.status === 'current' ? 'Together' : 'Past', noteText(c.notes)].filter(Boolean).join(', ')
    return a
      ? { href: `/love/${a.slug}`, title: `${c.name1} and ${c.name2}`, sub: `${sub}. Read how their charts fit.` }
      : { href: `/celebrity-birth-charts/compare/${c.slug1}-vs-${c.slug2}`, title: `${c.name1} and ${c.name2}`, sub }
  }).concat(articles.filter(a => !used.has(a.slug)).map(a => ({ href: `/love/${a.slug}`, title: a.label.replace(/ & /g, ' and '), sub: 'Read how their charts fit.' })))
  return (
    <main className="rdp"><div className="lrn">
      <LearnHero
        crumbs={[{ label: 'Compatibility', href: '/compatibility' }, { label: sign1, href: `/compatibility/${sign1.toLowerCase()}` }, { label: `${sign1} and ${sign2}` }]}
        disc={[signDisc(sign1), signDisc(sign2)]}
        kicker="Sign compatibility"
        title={`${sign1} and ${sign2}`}
      >
        <p>{pairData.summary}</p>
      </LearnHero>

      <Facts items={[
        { label: 'Elements', value: info1.element === info2.element ? `Both ${info1.element}` : `${info1.element} and ${info2.element}` },
        { label: 'Modalities', value: info1.modality === info2.modality ? `Both ${info1.modality}` : `${info1.modality} and ${info2.modality}` },
        { label: 'Angle', value: signAngle(sign1, sign2) },
        { label: 'Element match', value: match },
      ]} />

      <Prose title="The dynamic" text={pairData.dynamic} />

      <section className="lsec">
        <h2>Strengths</h2>
        <ul className="pts">{pairData.strengths.map(s => <li key={s}>{s}</li>)}</ul>
      </section>
      <section className="lsec">
        <h2>Challenges</h2>
        <ul className="pts">{pairData.challenges.map(c => <li key={c}>{c}</li>)}</ul>
      </section>

      <AskNext title="Is this the two of you?" text="Sun signs are only the start. Put in both birthdays and see how your whole charts fit together." href="/calculators/synastry?ref=compat-pair" button="Compare our charts" />

      {elemData ? (
        <Prose title={both(info1.element, info2.element, 'signs')} text={elemData.description}>
          <h3>How you talk</h3><p>{elemData.communication}</p>
          <h3>Love and intimacy</h3><p>{elemData.loveStyle}</p>
        </Prose>
      ) : null}

      {modData ? (
        <Prose title={both(info1.modality, info2.modality, 'signs')} text={modData.dynamic}>
          <h3>Where it rubs</h3><p>{modData.tension}</p>
        </Prose>
      ) : null}

      <Prose title="Growth edge" text={pairData.tip} />

      <NextLinks
        id="couples"
        title={`Famous ${sign1} and ${sign2} couples`}
        lede="Choose a couple to see how their full charts fit together."
        links={coupleLinks}
      />

      <section className="lsec">
        <h2>{sign1} with other signs</h2>
        <TileGrid items={others(sign1, sign2)} />
      </section>
      {!isSame ? (
        <section className="lsec">
          <h2>{sign2} with other signs</h2>
          <TileGrid items={others(sign2, sign1)} />
        </section>
      ) : null}

      <NextLinks links={[
        { href: '/calculators/synastry', title: 'Compare two full charts', sub: 'Sun signs are only the start. Your Moon, Venus, Mars and rising all shape how you love.' },
        { href: '/birth-chart?ref=compat-mid', title: 'Your free birth chart', sub: 'See what you bring to this pairing.' },
        { href: '/love/celebrity-couples', title: 'Celebrity couples', sub: 'Real charts, real compatibility.' },
        { href: `/compatibility/${sign1.toLowerCase()}`, title: `${sign1} with every sign`, sub: `All twelve pairings for ${sign1}, ranked.` },
      ]} />
    </div></main>
  )
}

// ─── Entry point ──────────────────────────────────────────────────────────────

export default function CompatibilityPage(props: Props) {
  if (props.mode === 'hub') return <HubPage {...props} />
  return <PairPage {...props} />
}
