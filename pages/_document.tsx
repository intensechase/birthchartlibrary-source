import { Html, Head, Main, NextScript } from 'next/document'
import { COOKIE_CHOICE_SCRIPT } from '@/lib/cookie-choice'
import { EARLY_TYPING_SCRIPT } from '@/lib/early-typing'

const ADSENSE_CLIENT = 'ca-pub-3785592967844957'
const ADSENSE_LATER = `(function(){var E=['scroll','pointerdown','keydown','touchstart'],o={passive:true,capture:true},done=false;
function go(){if(done)return;done=true;E.forEach(function(e){removeEventListener(e,go,o)});
var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';
s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}';document.head.appendChild(s)}
E.forEach(function(e){addEventListener(e,go,o)});
if(document.readyState==='complete')setTimeout(go,4000);else addEventListener('load',function(){setTimeout(go,4000)})})();`

export default function Document() {
  return (
    <Html lang="en" className="rd dark">
      <Head>
        <meta charSet="utf-8" />
        {/* Without initial-scale=1, mobile Safari occasionally lays the
            page out at 980px and shrinks, then won't re-fit after rotation.
            Next.js default is just width=device-width — override here. */}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Pinterest domain verification meta tag — inert, kept for when
            the channel resumes. The Pinterest tracking script that used to
            sit below this line was a second, independent copy of the tag
            already removed from _app.tsx — the "moved from _document.tsx"
            comment there was aspirational; this file kept its own copy the
            whole time, which is why it kept shipping after the first fix. */}
        <meta name="p:domain_verify" content="1cf83f790a224968cb7cf7271e152b6e" />
        <script dangerouslySetInnerHTML={{ __html: COOKIE_CHOICE_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: EARLY_TYPING_SCRIPT }} />
        {/* AdSense (owner 12/10, DR-13 option 3). The meta tag connects the site to the account for review
            (an official method: support.google.com/adsense/answer/12169212). The ~420 kB ad script itself
            loads AFTER the page: on the first scroll, tap or key, or 4 s after load, whichever comes first. */}
        <meta name="google-adsense-account" content={ADSENSE_CLIENT} />
        <script dangerouslySetInnerHTML={{ __html: ADSENSE_LATER }} />
      </Head>
      <body className="font-body flex flex-col min-h-screen">
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
