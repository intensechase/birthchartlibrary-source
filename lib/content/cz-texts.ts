// SERVER ONLY. Chinese zodiac writing from site_texts (moved out of lib/chinese-zodiac.ts 12/12, AGPL plan step 5,
// docs/site/2026-12-11-agpl-plan.md). Kinds: cz-animal (12), cz-element (5), cz-animal-element (60, key "Fire Rat").
// Facts (animals, elements, years, New Year dates) stay in lib/chinese-zodiac.ts.
import { siteTexts } from '@/lib/content/site-texts'

export type AnimalText = { traits: string; strengths: string; challenges: string; compatibility: string; description: string }

/** One animal's texts, or null for an unknown name. */
export async function czAnimal(name: string): Promise<AnimalText | null> {
  return (await siteTexts<AnimalText>('cz-animal')).get(name) ?? null
}

/** Animal -> its short traits line, for lists and the calculator. */
export async function czTraits(): Promise<Record<string, string>> {
  return Object.fromEntries([...(await siteTexts<AnimalText>('cz-animal'))].map(([k, v]) => [k, v.traits]))
}

/** The combined text for one element + animal ("Fire Rat"), falling back to the element's own text. */
export async function czAnimalElement(animal: string, element: string): Promise<string> {
  const [combos, elements] = await Promise.all([siteTexts<string>('cz-animal-element'), siteTexts<string>('cz-element')])
  const text = combos.get(`${element} ${animal}`) ?? elements.get(element)
  if (!text) throw new Error(`cz texts: nothing for ${element} ${animal}`)
  return text
}
