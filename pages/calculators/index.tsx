import Head from 'next/head'
import ChartTool, { ToolDoors } from '@/components/redesign/ChartTool'

// ---------------------------------------------------------------------
// Stage 'tools': the calculators as plain doors. Every chart tool opens the
// same form and lands on the whole chart.
// ---------------------------------------------------------------------
function ToolsHub() {
  return (
    <ChartTool
      head={
        <Head>
          <title>Free Astrology Calculators | Birth Chart Library</title>
          <meta name="description" content="Free astrology calculators: your full birth chart with your Sun, Moon and rising signs first, two charts compared, your Saturn return dates, and your Chinese zodiac animal. No account needed." />
          <link rel="canonical" href="https://birthchartlibrary.com/calculators" key="canonical" />
        </Head>
      }
      title="Free astrology calculators"
      sub="Pick one, or start with your whole birth chart below. All free, no account."
      submitText="See the chart"
      saveRef="calc-hub"
      focus="big3"
      before={<><ToolDoors title="Pick a calculator" only={['/calculators/rising-sign', '/calculators/sun-moon-rising', '/calculators/synastry', '/calculators/saturn-return', '/calculators/chinese-zodiac', '/celebrity-match', '/love/celebrity-couples', '/embed']} /><h2 className="formhead">Your whole birth chart</h2><p className="sub">Enter the birth date, time and place once, and you get every planet, sign and house, with the Sun, Moon and rising signs first.</p></>}
    />
  )
}

export default function CalculatorsPage() {
  return <ToolsHub />
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
