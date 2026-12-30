import { Disc } from '@/components/redesign/Disc'
import { houseDisc } from '@/lib/redesign/astro'

// Lesson 14: the twelve houses as rooms, laid out as on the wheel (1st on the left, counterclockwise, the top two rows above the
// horizon). A still picture that is also the index: each room jumps to its house in the list below. No script.
const ROOMS: [number, number, string][] = [
  [3, 1, 'You'], [4, 1, 'Money'], [4, 2, 'Talk'], [4, 3, 'Home'], [4, 4, 'Fun'], [3, 4, 'Daily work'],
  [2, 4, 'Partners'], [1, 4, 'Shared money'], [1, 3, 'Travel'], [1, 2, 'Career'], [1, 1, 'Friends'], [2, 1, 'Time alone'],
]
export default function HousePlan() {
  return (
    <nav className="hplan" aria-label="Jump to a house">
      {ROOMS.map(([r, c, name], i) => (
        <a key={name} href={`#house-${i + 1}`} className={i > 5 ? 'up' : undefined} style={{ gridArea: `${r}/${c}` }}>
          <Disc disc={houseDisc(i + 1)} size={34} /><span>{name}</span>
        </a>
      ))}
      <p><b>Twelve rooms</b>Tap one to read about it.</p>
    </nav>
  )
}
