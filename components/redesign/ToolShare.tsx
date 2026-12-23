import { useState } from 'react'
import Link from 'next/link'

// "Link to this" for a tool page: the address, a ready link for a website, and the widget. One tap copies each.
function Copy({ label, text, code }: { label: string; text: string; code?: boolean }) {
  const [said, setSaid] = useState<'' | 'ok' | 'no'>('')
  async function copy() {
    try { await navigator.clipboard.writeText(text); setSaid('ok') } catch { setSaid('no') }
    setTimeout(() => setSaid(''), 2500)
  }
  return (
    <div className="tshare">
      <div><b>{label}</b><button type="button" className="btn ghost" onClick={copy} aria-label={`Copy: ${label}`}><span aria-live="polite">{said === 'ok' ? 'Copied' : said === 'no' ? 'Select and copy' : 'Copy'}</span></button></div>
      {code ? <pre tabIndex={0}>{text}</pre> : <p>{text}</p>}
    </div>
  )
}

export const widgetCode = (o: { src: string; height: number; title: string; page: string; name: string }) => `<iframe
  src="${o.src}"
  width="100%"
  height="${o.height}"
  frameborder="0"
  loading="lazy"
  style="border:none;border-radius:12px;max-width:480px;"
  title="${o.title}"
></iframe>
<p style="font-size:12px;margin:6px 0 0;">${o.name} by <a href="${o.page}">Birth Chart Library</a></p>`

export default function ToolShare({ url, name, widget, height }: { url: string; name: string; widget: string; height: number }) {
  return (
    <section className="lsec" id="link">
      <h2>Link to this calculator</h2>
      <p>It's free to link to, quote, or put on your own site. No permission needed.</p>
      <Copy label="The address" text={url} />
      <Copy label="A link for your website" code text={`<a href="${url}">${name}</a> (Birth Chart Library)`} />
      <Copy label="The calculator itself, for your website" code text={widgetCode({ src: widget, height, title: name, page: url, name })} />
      <p><Link className="tlink" href="/embed#saturn-return">See the widget, light and dark</Link></p>
    </section>
  )
}
