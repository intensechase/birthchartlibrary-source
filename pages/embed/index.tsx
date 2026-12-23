import Head from 'next/head'
import { useState } from 'react'
import { TextPage } from '@/components/redesign/Learn'
import { widgetCode } from '@/components/redesign/ToolShare'

const saturnCode = (dark: boolean) => widgetCode({
  src: `https://birthchartlibrary.com/embed/saturn-return${dark ? '?theme=dark' : ''}`, height: 620,
  title: 'Saturn return calculator', name: 'Saturn return calculator', page: 'https://birthchartlibrary.com/calculators/saturn-return',
})

const LIGHT_CODE = `<iframe
  src="https://birthchartlibrary.com/embed/birth-chart"
  width="100%"
  height="480"
  frameborder="0"
  style="border:none;border-radius:12px;max-width:480px;"
  title="Free Birth Chart Calculator"
></iframe>
<p style="font-size:12px;margin:6px 0 0;">Free birth chart calculator by <a href="https://birthchartlibrary.com/birth-chart">Birth Chart Library</a></p>`

const DARK_CODE = `<iframe
  src="https://birthchartlibrary.com/embed/birth-chart?theme=dark"
  width="100%"
  height="480"
  frameborder="0"
  style="border:none;border-radius:12px;max-width:480px;"
  title="Free Birth Chart Calculator"
></iframe>
<p style="font-size:12px;margin:6px 0 0;">Free birth chart calculator by <a href="https://birthchartlibrary.com/birth-chart">Birth Chart Library</a></p>`

function CopyBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div>
      <pre style={{ whiteSpace: 'pre-wrap', overflowX: 'auto', fontSize: 13, lineHeight: 1.5, padding: 16, borderRadius: 12, background: 'var(--panel)', border: '1px solid var(--rule)' }}>{code}</pre>
      <p><button type="button" className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy the code'}</button></p>
    </div>
  )
}

function Preview({ dark, src = dark ? '/embed/birth-chart?theme=dark' : '/embed/birth-chart', height = 480, title = `Birth chart widget preview, ${dark ? 'dark' : 'light'}` }: { dark?: boolean; src?: string; height?: number; title?: string }) {
  return (
    <div style={{ height, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--rule)', margin: '12px 0' }}>
      <iframe src={src} width="100%" height={height} frameBorder="0" title={title} loading="lazy" />
    </div>
  )
}

export default function EmbedIndex() {
  return (
    <>
      <Head>
        <title>Free Astrology Widgets for Your Website | Birth Chart Library</title>
        <meta name="description" content="Put a free birth chart calculator or Saturn return calculator on your website or blog. Paste one block of HTML, no signup." />
      </Head>
      <TextPage title="Free astrology widgets for your site" lead={<>For publishers and bloggers: paste one block of HTML and your readers can use the calculator without leaving your page. Free, no signup, no key. There are two: the birth chart, and the <a href="#saturn-return">Saturn return</a>.</>}>
        <h2>Birth chart calculator</h2>
        <ul>
          <li>Works out the Sun, Moon and rising sign from a birth date, time and city.</li>
          <li>Shows a one line reading for each, and links to a full free chart here.</li>
          <li>Works on any site: WordPress, Squarespace, Wix or plain HTML.</li>
        </ul>
        <p>For white or light sites:</p>
        <Preview />
        <CopyBlock code={LIGHT_CODE} />
        <p>For dark sites:</p>
        <Preview dark />
        <CopyBlock code={DARK_CODE} />
        <h2 id="saturn-return">Saturn return calculator</h2>
        <p>Your readers enter a birth date and see when their first, second, and third Saturn returns happen. No birth time, and the date never leaves their browser. The full version is <a href="/calculators/saturn-return">here</a>.</p>
        <Preview src="/embed/saturn-return" height={620} title="Saturn return widget preview, light" />
        <CopyBlock code={saturnCode(false)} />
        <p>For dark sites:</p>
        <Preview src="/embed/saturn-return?theme=dark" height={620} title="Saturn return widget preview, dark" />
        <CopyBlock code={saturnCode(true)} />
        <p>Questions? Write to <a href="mailto:librarian@birthchartlibrary.com">librarian@birthchartlibrary.com</a>.</p>
      </TextPage>
    </>
  )
}
