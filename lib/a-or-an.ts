/** "an Earth", "a Fire": for sign, element, and animal names, which all sound the way they're spelled. */
export const aOrAn = (word: string) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`
