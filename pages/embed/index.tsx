import Head from 'next/head'
import { useState } from 'react'
import { TextPage } from '@/components/redesign/Learn'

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

function Preview({ dark }: { dark?: boolean }) {
  return (
    <div style={{ height: 480, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--rule)', margin: '12px 0' }}>
      <iframe src={dark ? '/embed/birth-chart?theme=dark' : '/embed/birth-chart'} width="100%" height="480" frameBorder="0" title={`Birth chart widget preview, ${dark ? 'dark' : 'light'}`} />
    </div>
  )
}

export default function EmbedIndex() {
  return (
    <>
      <Head>
        <title>Embed a Free Birth Chart Calculator | Birth Chart Library</title>
        <meta name="description" content="Add a free birth chart calculator to your website or blog. Paste one line of HTML, no signup required." />
      </Head>
      <TextPage title="Embed a free birth chart calculator" lead={<>For publishers and bloggers: paste one block of HTML and your readers can work out their Sun, Moon and rising sign without leaving your page. Free, no signup, no key.</>}>
        <h2>What it does</h2>
        <ul>
          <li>Works out the Sun, Moon and rising sign from a birth date, time and city.</li>
          <li>Shows a one line reading for each, and links to a full free chart here.</li>
          <li>Works on any site: WordPress, Squarespace, Wix or plain HTML.</li>
        </ul>
        <h2>Light version</h2>
        <p>For white or light sites.</p>
        <Preview />
        <CopyBlock code={LIGHT_CODE} />
        <h2>Dark version</h2>
        <p>For dark sites.</p>
        <Preview dark />
        <CopyBlock code={DARK_CODE} />
        <p>Questions? Write to <a href="mailto:librarian@birthchartlibrary.com">librarian@birthchartlibrary.com</a>.</p>
      </TextPage>
    </>
  )
}
