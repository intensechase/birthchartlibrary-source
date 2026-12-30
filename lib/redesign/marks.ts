// Element, mode and polarity mark paths, on a 24 grid: [line, filled part]. Drawn by GroupMark (Disc.tsx) and lesson-decor.ts.
const circ = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
export const MARK: Record<string, [string, string]> = {
  Fire: ['M12 4L20 18H4Z', ''], Earth: ['M12 20L4 6H20ZM6.3 10H17.7', ''], Air: ['M12 4L20 18H4ZM6.3 14H17.7', ''], Water: ['M12 20L4 6H20Z', ''],
  Cardinal: ['M12 20V5M6 11L12 5L18 11', ''], Fixed: ['M6 6H18V18H6Z', ''], Mutable: ['M3.5 12C6 6.5 9.5 6.5 12 12S18 17.5 20.5 12', ''],
  Active: [circ(12, 12, 7), ''], Receptive: [circ(12, 12, 7), circ(12, 12, 7)],
}
