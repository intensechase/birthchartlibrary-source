// The Placidus / Whole Sign choice on the chart wheel and the chart sheet (owner 12/13). It sets the same remembered choice
// as the Whole Sign switch in the Houses section, so the whole page follows. Absent when the chart can only use one system.
export interface HouseChoice { whole: boolean; set: (whole: boolean) => void }

// Two buttons, not a switch: here the reader is choosing between two named systems, not turning one on.
export default function HouseSwitch({ houses }: { houses: HouseChoice }) {
  return (
    <div className="hsys" role="group" aria-label="House system">
      <button type="button" aria-pressed={!houses.whole} onClick={() => houses.set(false)}>Placidus</button>
      <button type="button" aria-pressed={houses.whole} onClick={() => houses.set(true)}>Whole Sign</button>
    </div>
  )
}
