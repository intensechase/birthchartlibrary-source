// People never featured on Reddit or social, even when the library has a profile for them
// (owner 2026-08-15 and 2026-11-21: "make a profile, but don't feature them"). One list for every
// social pick: scripts/reddit-day.ts now, the Birth Chart of the Day bot later. Borderline names go
// to the owner before they're added. Memory: feedback_bcl_social_blocklist.
export const SOCIAL_BLOCKLIST = new Set([
  // Abusers and violent criminals (owner 8/15; from the old daily-reddit-post.ts list)
  'Matt Gaetz', 'Harvey Weinstein', 'Bill Cosby', 'R. Kelly', 'Jeffrey Epstein', 'OJ Simpson', 'O. J. Simpson',
  'Susan Atkins', 'Patricia Krenwinkel', 'Charles Manson', 'Ted Bundy', 'John Wayne Gacy', 'Woody Allen',
  // Profile yes, feature no (owner 11/21)
  'Danny Masterson', 'Ronnie Radke', 'Anna Delvey', 'Ayn Rand', 'Mitch McConnell', 'Nikita Khrushchev', 'Cory Booker',
])

export const isFeaturable = (name: string) => !SOCIAL_BLOCKLIST.has(name.trim())
