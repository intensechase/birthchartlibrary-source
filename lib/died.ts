// SERVER ONLY. Has this person died? For cards about the current year, such as the numerology Personal Year
// (owner 12/29). The list and how to add to it: data/died.json.
import DATA from '@/data/died.json'

const died = DATA.died as Record<string, string>

export const hasDied = (slug: string): boolean => Object.prototype.hasOwnProperty.call(died, slug)
