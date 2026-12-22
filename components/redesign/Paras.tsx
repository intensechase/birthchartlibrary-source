// Paragraphs of a reading text. A paragraph whose lines all start with "- " is the key points list
// (owner 12/22: key points first, then the full reading); everything else is a plain paragraph.
export const isList = (p: string) => p.split('\n').every(l => l.startsWith('- '))

export default function Paras({ paras }: { paras: string[] }) {
  return (
    <>
      {paras.map((p, i) => isList(p)
        ? <ul className="kp" key={i}>{p.split('\n').map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>
        : <p key={i}>{p}</p>)}
    </>
  )
}
