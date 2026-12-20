// Short plain "What X is" intros for chart cards only (own chart + celebrity charts), owner 12/9
// (review 3, item 12: "chart cards only"). The library hub pages keep their own longer texts in
// lib/interpretations (planets.ts, signs.ts, houses.ts); the card links to those ("All about ...").
// Plain voice: docs/STYLE.md sections 8 and 10. Third person, no fate words, no Lilly quotes (the hub has them).
// House nicknames and planetary joys live ONLY here, on the house card (owner 12/9, STYLE 10).

export const CARD_BODY_INTRO: Record<string, string> = {
  // Owner 12/16 ("looks good"): Sun session wrap-up, from the owner-chart pilot line.
  SUN: 'The Sun is the center of the chart: identity, will, and whatever makes a person feel most alive. Its sign is the style, and its house is where in life it gets spent. When someone is living their Sun, they light up; when they aren\'t, life goes a little gray, even if everything looks fine on paper. With the Moon, it is one of the two "lights" of traditional astrology.',
  // Owner 12/16: Moon session wrap-up.
  MOON: 'The Moon is the private side of the chart: feelings, needs, and habits, and what a person does before they\'ve had time to think. Its sign is how a feeling moves through them, and its house is where they go for comfort. Plenty of people recognize their Moon faster than their Sun. It changes sign every two or three days, so two people born in the same week can need very different things to feel safe.',
  // Owner 12/17: Mercury session wrap-up.
  MERCURY: 'Mercury is the mind at work: how a person thinks, talks, learns, and texts. Its sign is the style, fast or careful, logical or by feel, and its house is what the mind keeps chewing on. It\'s the planet of the message, the question, and the misunderstanding. Mercury never strays more than about 28° from the Sun, so it is always in the Sun\'s sign or the one next door.',
  // Owner 12/17: Venus session wrap-up.
  VENUS: 'Venus is what a person loves, and how they love it: people, beauty, pleasure, and whatever seems worth the money. Its sign is the taste, and the way affection comes out, fast or slow, out loud or in small favors. Its house is where life feels sweetest. It\'s the planet of the crush, the good chair, and the gift that took some thought. Venus never strays more than about 47° from the Sun, so it is always in the Sun\'s sign or within two signs of it.',
  MARS: 'Mars is drive: how a person goes after what they want, and what they do when they\'re angry. Its sign is the method, a straight run or a long plan, out loud or under the surface, and its house is where they push hardest. It\'s the planet of the first move, the stuck lid, and the argument replayed in the shower. Mars spends about six weeks in a sign, but in the years it turns retrograde it can stay in one for six months or more.',
  JUPITER: 'Jupiter is what a person believes in, where they grow, and what they\'re generous with: where luck tends to turn up, and where they\'re likely to overdo it. Its sign is the style of that faith, careful or headlong, out loud or quiet, and its house is where the openings tend to come. It\'s the planet of the second helping, the open door and the hunch that paid off. Jupiter spends about a year in each sign, so most people born in the same year share it.',
  // Owner 12/18 ("yes, use that explainer"): Saturn session wrap-up.
  SATURN: 'Saturn is what a person takes seriously: duty, patience, the rules they keep and the skills they earn the slow way. Its sign is the style of that seriousness, stern or gentle, out loud or quietly, and its house is where life asks for practice and pays it back over time. It\'s the planet of the kept promise, the long apprenticeship and the dry remark. Saturn spends about two and a half years in each sign, so people born close together share it.',
  // Owner 12/18 ("yes, continue"): Uranus session wrap-up, kept as written.
  URANUS: 'Uranus, found in 1781, stands for change, independence, and invention. It spends about seven years in each sign, so its sign describes a generation more than a person. Its house is the personal part: where someone wants freedom, breaks from habit, or gets sudden turns.',
  // Owner 12/18 ("yes, continue"): Neptune session wrap-up, kept as written.
  NEPTUNE: 'Neptune, found in 1846, stands for imagination, ideals, compassion, and escape. It spends about fourteen years in each sign, so its sign is shared by a whole generation. Its house is the personal part: where someone dreams, gives freely, or sees what they hope to see.',
  PLUTO: 'Pluto, found in 1930, stands for power, depth, and change that goes all the way down. It stays in a sign for twelve to thirty years, so its sign marks a generation. Its house is the personal part: where someone meets intensity, control, loss, and renewal.',
  // Owner 12/18 ("yes"): North Node session wrap-up.
  NORTH_NODE: 'The North Node isn\'t a planet. It\'s one of two points where the Moon\'s path crosses the Sun\'s, and astrologers read it as the direction a person grows in: skills that feel new and a little uncomfortable. The South Node, always directly opposite, is the old habit, the thing someone is already good at and falls back on. Both stay in the same pair of signs for about a year and a half, so friends the same age often share them. Its house is the personal part.',
  // Owner 12/18 ("yes"): Chiron session wrap-up.
  CHIRON: 'Chiron is a small body found in 1977, named for the centaur in Greek myth who healed others but could not heal himself. Astrologers read it as a sore spot that never fully goes away, and the skill a person builds from living with it, often by helping others with the same thing. It stays in one sign for years, so people the same age share it. Its house is the personal part.',
  LILITH: 'Black Moon Lilith is not a body but a point: the far end of the Moon\'s orbit, where it is farthest from Earth. Modern astrologers read it as the part of a person that refuses to be tamed: desires, anger, or independence that others may push back on. It spends about nine months in each sign.',
}

export const CARD_SIGN_INTRO: Record<string, string> = {
  Aries: 'Aries is cardinal fire, the first sign, ruled by Mars. It acts first and asks later: direct, brave, competitive, and impatient. Planets here want to start things and go first. The catch is finishing what was started.',
  Taurus: 'Taurus is fixed earth, ruled by Venus. It is steady, patient, and loyal, and it trusts what it can touch: good food, comfort, money in the bank. Planets here move slowly and hold on. The catch is stubbornness.',
  Gemini: 'Gemini is mutable air, ruled by Mercury. It is curious, quick, and talkative, interested in everything and happy to hold two ideas at once. Planets here want variety and conversation. The catch is spreading too thin.',
  Cancer: 'Cancer is cardinal water, ruled by the Moon. It is caring, protective, and loyal to home and family, and it remembers everything. Planets here act from feeling and look after people. The catch is retreating into the shell when hurt.',
  Leo: 'Leo is fixed fire, ruled by the Sun. It is warm, proud, generous, and wants to be seen. Planets here like to create, lead, and play. The catch is needing applause more than the work itself.',
  Virgo: 'Virgo is mutable earth, ruled by Mercury. It notices details, wants things done right, and likes to be useful. Planets here work carefully and improve whatever they touch. The catch is worry and harsh self-criticism.',
  Libra: 'Libra is cardinal air, ruled by Venus. It cares about fairness, beauty, and getting along, and it sees every side. Planets here work through partnership and good manners. The catch is giving up what it wants to keep the peace.',
  Scorpio: 'Scorpio is fixed water, ruled by Mars in traditional astrology and by Pluto in modern astrology. It is intense, private, loyal, and drawn to what is hidden. Planets here go deep and hold on. The catch is suspicion and holding grudges.',
  Sagittarius: 'Sagittarius is mutable fire, ruled by Jupiter. It is hopeful, frank, and restless, drawn to travel, ideas, and big questions. Planets here want room to explore. The catch is leaving before the work is done.',
  Capricorn: 'Capricorn is cardinal earth, ruled by Saturn. It is ambitious, patient, and practical, built for the long climb. Planets here work steadily toward goals that last. The catch is all work and too little rest.',
  Aquarius: 'Aquarius is fixed air, ruled by Saturn in traditional astrology and by Uranus in modern astrology. It is independent, original, and interested in groups and the future. Planets here think for themselves. The catch is keeping people at a distance.',
  Pisces: 'Pisces is mutable water, ruled by Jupiter in traditional astrology and by Neptune in modern astrology. It is gentle, imaginative, and deeply sympathetic. Planets here soak up moods and want to help. The catch is blurry boundaries and drifting.',
}

export const CARD_HOUSE_INTRO: Record<number, string> = {
  1: 'The 1st house is the self: the body, the looks, and the first impression a person makes. It begins at the rising sign. Planets here show up in how someone meets the world, often before they say a word. Tradition calls it the Helm, and says Mercury has its joy here.',
  2: 'The 2nd house covers money, possessions, and what a person values, including how they value themselves. Planets here show how someone earns, spends, and builds security.',
  3: 'The 3rd house covers everyday talk, learning, siblings, neighbors, and short trips. Planets here shape how someone thinks out loud, writes, and gets around their local world. Tradition says the Moon has its joy here.',
  4: 'The 4th house is home, family, and roots: where a person comes from and what they come back to. It sits at the bottom of the chart. Planets here shape private life and the need for a safe base.',
  5: 'The 5th house covers fun, romance, creativity, and children. Planets here show how someone plays, flirts, makes things, and enjoys life for its own sake. Tradition says Venus has its joy here.',
  6: 'The 6th house covers daily work, routines, health habits, and service. Planets here show how someone handles the to-do list, the job, and looking after the body. Tradition says Mars has its joy here.',
  7: 'The 7th house covers partners: marriage, close one-to-one bonds, business partners, and open rivals. It begins at the Descendant, opposite the rising sign. Planets here show what a person looks for in others and meets through them.',
  8: 'The 8th house covers shared money, debt, inheritance, intimacy, and loss. Planets here show how someone handles trust, other people\'s resources, and the big changes that can\'t be undone.',
  9: 'The 9th house covers belief, higher learning, long journeys, law, and publishing. Planets here show how someone builds a worldview and how far they want to roam, in mind or on a map. Tradition says the Sun has its joy here.',
  10: 'The 10th house covers career, reputation, and public life: what a person is known for. In most house systems it begins at the Midheaven, the top of the chart. Planets here are the most visible in the chart.',
  11: 'The 11th house covers friends, groups, networks, and hopes for the future. Planets here show the kind of people someone gathers and the causes they join. Tradition calls it Good Spirit, and says Jupiter has its joy here.',
  12: 'The 12th house covers solitude, rest, hidden things, and quiet help given or received. Planets here work behind the scenes and often show up in private, in dreams, or in time alone. Tradition calls it Bad Spirit, and says Saturn has its joy here.',
}

// Stellium card (owner 12/9, STYLE 10: the "all together" reading lives on this card so each planet's
// own text keeps to its own job). STELLIUM_SIGN: what a chart heavy in the sign is like.
// STELLIUM_OPP: the opposite sign's quality, the usual quiet side of such a chart.
export const STELLIUM_SIGN: Record<string, string> = {
  Aries: 'Several planets in Aries make a chart that starts fast and hates waiting: brave, direct, quick to act, and quick to lose interest.',
  Taurus: 'Several planets in Taurus make a chart that moves slowly and holds on: steady, sensual, loyal, and very hard to rush.',
  Gemini: 'Several planets in Gemini make a chart that never stops talking to itself: curious, quick, sociable, with three projects going and a fourth in mind.',
  Cancer: 'Several planets in Cancer make a chart that leads with feeling: protective, sentimental, tuned to moods, with home and family behind most decisions.',
  Leo: 'Several planets in Leo make a chart that runs warm and loud: generous, creative, loyal, and very hard to ignore.',
  Virgo: 'Several planets in Virgo make a chart that is always improving something: careful, useful, modest, with an eye that finds the flaw first.',
  Libra: 'Several planets in Libra make a chart built around other people: charming, fair-minded, and always weighing the other side.',
  Scorpio: 'Several planets in Scorpio make a chart with no interest in the shallow end: intense, private, loyal, and all in.',
  Sagittarius: 'Several planets in Sagittarius make a chart that keeps reaching: restless, frank, hopeful, and hard to fence in.',
  Capricorn: 'Several planets in Capricorn make a chart built for the long game: ambitious, patient, dry-humored, and serious about results.',
  Aquarius: 'Several planets in Aquarius make a chart a step outside the crowd: independent, original, and more at home with ideas than with fuss.',
  Pisces: 'Several planets in Pisces make a chart with soft edges: imaginative, sympathetic, and quick to feel what others feel.',
}
export const STELLIUM_OPP: Record<string, string> = {
  Aries: 'acting alone, without waiting for agreement',
  Taurus: 'slowing down and enjoying what is already here',
  Gemini: 'asking questions and trying on other points of view',
  Cancer: 'a private home base and letting someone else do the caring',
  Leo: 'taking the spotlight without apologizing for it',
  Virgo: 'the details, the routine, and the dull practical fixes',
  Libra: 'compromise and making room for someone else\'s way',
  Scorpio: 'depth, privacy, and sitting with hard feelings',
  Sagittarius: 'the big picture and a little faith in where things are heading',
  Capricorn: 'structure, patience, and long plans',
  Aquarius: 'sharing the stage with the group and keeping a cool head',
  Pisces: 'letting go, resting, and trusting what can\'t be planned',
}
// What each body's text covers, so the stellium card can say how the cluster runs through the chart.
export const STELLIUM_JOB: Record<string, (you: boolean) => string> = {
  SUN: y => (y ? 'who you are' : 'who they are'),
  MOON: y => (y ? 'what makes you feel safe' : 'what makes them feel safe'),
  MERCURY: y => (y ? 'how you talk' : 'how they talk'),
  VENUS: y => (y ? 'how you love' : 'how they love'),
  MARS: y => (y ? 'how you go after things' : 'how they go after things'),
  JUPITER: y => (y ? 'where you grow' : 'where they grow'),
  SATURN: y => (y ? 'where you dig in' : 'where they dig in'),
  URANUS: y => (y ? 'where you break the pattern' : 'where they break the pattern'),
  NEPTUNE: y => (y ? 'where you dream' : 'where they dream'),
  PLUTO: y => (y ? 'where you go deep' : 'where they go deep'),
}
