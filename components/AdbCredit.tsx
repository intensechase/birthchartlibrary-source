// Our license asks for a link back to the Astro-Databank page of every record we show.
// ADB on cards and lists, ADB and the collector on profiles (owner 2026-11-23).
export function AdbCredit({ url, collector, name, className = 'adbc' }: { url: string; collector?: string | null; name?: string; className?: string }) {
  const label = `ADB: birth data${name ? ` for ${name}` : ''} from Astro-Databank${collector ? `, collected by ${collector}` : ''}. Opens in a new tab`
  return (
    <a className={className} href={url} target="_blank" rel="noopener" aria-label={label}>
      {collector ? `Source: ADB, ${collector}` : 'ADB'}
    </a>
  )
}
