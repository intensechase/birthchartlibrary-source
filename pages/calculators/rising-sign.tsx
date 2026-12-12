import Head from 'next/head'
import { breadcrumbSchema, toolSchema, howToSchema, jsonLd } from '@/lib/schema'
import ChartTool, { ToolDoors } from '@/components/redesign/ChartTool'
import { Crumbs, Prose, NextLinks } from '@/components/redesign/Learn'

// ---------------------------------------------------------------------
// Stage 'tools': the chart form itself. The answer is the whole chart, with
// the rising sign in the Big Three at the top.
// ---------------------------------------------------------------------
const URL = 'https://birthchartlibrary.com/calculators/rising-sign'

const TOOL_HEAD = (
  <>
    <Head>
      <title>Rising Sign Calculator: find your ascendant free | Birth Chart Library</title>
      <meta name="description" content="Find your rising sign free. Enter the birth date, time and place and see the sign that was coming up in the east when you were born, with the whole chart around it." />
      <link rel="canonical" href={URL} key="canonical" />
      <meta property="og:title" content="Rising Sign Calculator: find your ascendant free" />
      <meta property="og:description" content="The sign that was coming up in the east when you were born, with the whole chart around it, read plainly." />
      <meta property="og:url" content={URL} />
      <meta name="twitter:card" content="summary" />
    </Head>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
      { name: 'Home', url: 'https://birthchartlibrary.com' },
      { name: 'Calculators', url: 'https://birthchartlibrary.com/calculators' },
      { name: 'Rising Sign Calculator', url: URL },
    ])) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(toolSchema({
      name: 'Rising Sign Calculator',
      description: 'Free rising sign (ascendant) calculator. Enter the birth date, time and place to find the rising sign and see the full birth chart.',
      url: URL,
      keywords: 'rising sign calculator, ascendant calculator, free rising sign, what is my rising sign',
    })) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(howToSchema({
      name: 'How to Find Your Rising Sign',
      description: 'Find your rising sign (ascendant) from the birth date, birth time and birth place.',
      totalTime: 'PT2M',
      url: URL,
      steps: [
        { name: 'Enter the birth date', text: 'Pick the date of birth.' },
        { name: 'Enter the birth time', text: 'The rising sign changes about every two hours, so the time matters. A birth certificate is the best source.' },
        { name: 'Pick the birth place', text: 'Type the city and choose it from the list. The rising sign depends on where the birth happened as well as when.' },
        { name: 'See the chart', text: 'The rising sign shows in the Big Three at the top of the chart, with every planet and house below it.' },
      ],
    })) }} />
  </>
)

function RisingTool() {
  return (
    <ChartTool
      head={TOOL_HEAD}
      top={<Crumbs items={[{ label: 'Calculators', href: '/calculators' }, { label: 'Rising sign' }]} />}
      title="Find your rising sign"
      sub="The sign that was coming up in the east when you were born. Enter the birth time and place and you get it, with the whole chart around it. Free, no account."
      submitText="Find my rising sign"
      saveRef="calc-rising"
      focus="rising"
      after={
        <>
          <Prose id="what" title="What the rising sign is">
            <p>The rising sign, or ascendant, is the sign on the eastern horizon at the moment of birth. The Earth turns all twelve signs past that horizon once a day, so a new one rises about every two hours. That is why the birth time matters more here than anywhere else in the chart.</p>
            <p>It also sets the houses. The rising sign begins the 1st house and the signs follow in order around the chart, so the same time that gives the rising sign places every planet in a house.</p>
            <p>No birth time? You still get the Sun, the Moon and every planet by sign. The rising sign and houses are left out rather than guessed.</p>
          </Prose>
          <NextLinks title="Read more" links={[
            { href: '/rising-signs', title: 'The twelve rising signs', sub: 'What each one looks like from the outside' },
            { href: '/astrology-houses/1', title: 'The 1st house', sub: 'The house the rising sign begins' },
            { href: '/celebrity-birth-charts', title: 'Celebrity birth charts', sub: 'Real charts with sourced birth times' },
          ]} />
          <ToolDoors skip="/calculators/rising-sign" />
        </>
      }
    />
  )
}

export default function RisingSignPage() {
  return <RisingTool />
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
