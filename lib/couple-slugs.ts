import { loveLive } from '@/lib/retired-love'

// Shared slug logic for data/celebrity-couples.csv, used by the couples hub,
// compatibility pages and each celebrity's "Featured Relationships" block.
//
// The CSV stores display names, and slugifying a few of them doesn't produce
// the celebrity's real slug ("A$AP Rocky" → "a-ap-rocky", but the page is
// /asap-rocky). Every couple link built from those names 404'd — found
// 2026-10-15 in the sitemap link audit.
const NAME_SLUG_OVERRIDES: Record<string, string> = {
  'A$AP Rocky': 'asap-rocky',
  "A'ja Wilson": 'aja-wilson',
  'Catherine Princess of Wales': 'catherine-middleton',
  'Timothée Chalamet': 'timothee-hal-chalamet',
  'Penélope Cruz': 'penlope-cruz',
}

export function coupleNameToSlug(name: string): string {
  const n = name.trim()
  return NAME_SLUG_OVERRIDES[n] ?? n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// compareSlug ("{slug1}-vs-{slug2}", CSV order) → /love article slug. Couples
// without an article link to /celebrity-birth-charts/compare/{compareSlug}.
export const COUPLE_LOVE_ARTICLES: Record<string, string> = {
  'beyonce-vs-jay-z': 'beyonce-and-jay-z',
  'blake-lively-vs-ryan-reynolds': 'blake-lively-and-ryan-reynolds',
  'chrissy-teigen-vs-john-legend': 'chrissy-teigen-and-john-legend',
  'taylor-swift-vs-travis-kelce': 'taylor-swift-and-travis-kelce',
  'priyanka-chopra-vs-nick-jonas': 'priyanka-chopra-and-nick-jonas',
  'hailey-bieber-vs-justin-bieber': 'justin-and-hailey-bieber',
  'emily-blunt-vs-john-krasinski': 'emily-blunt-and-john-krasinski',
  'penlope-cruz-vs-javier-bardem': 'penelope-cruz-and-javier-bardem',
  'victoria-beckham-vs-david-beckham': 'david-and-victoria-beckham',
  'catherine-middleton-vs-prince-william': 'kate-and-prince-william',
  'meghan-markle-vs-prince-harry': 'prince-harry-and-meghan-markle',
  'amal-clooney-vs-george-clooney': 'george-and-amal-clooney',
  'mila-kunis-vs-ashton-kutcher': 'mila-kunis-and-ashton-kutcher',
  'kristen-bell-vs-dax-shepard': 'kristen-bell-and-dax-shepard',
  'katy-perry-vs-orlando-bloom': 'katy-perry-and-orlando-bloom',
  'nicole-kidman-vs-keith-urban': 'nicole-kidman-and-keith-urban',
  'faith-hill-vs-tim-mcgraw': 'faith-hill-and-tim-mcgraw',
  'pink-vs-carey-hart': 'pink-and-carey-hart',
  'elton-john-vs-david-furnish': 'elton-john-and-david-furnish',
  'rihanna-vs-asap-rocky': 'rihanna-and-asap-rocky',
  'kourtney-kardashian-vs-travis-barker': 'kourtney-kardashian-and-travis-barker',
  'selena-gomez-vs-benny-blanco': 'selena-gomez-and-benny-blanco',
  'ariana-grande-vs-ethan-slater': 'ariana-grande-and-ethan-slater',
  'goldie-hawn-vs-kurt-russell': 'goldie-hawn-and-kurt-russell',
  'dolly-parton-vs-carl-dean': 'dolly-parton-and-carl-dean',
  'barack-obama-vs-michelle-obama': 'barack-and-michelle-obama',
  'chris-pratt-vs-katherine-schwarzenegger': 'chris-pratt-and-katherine-schwarzenegger',
  'adele-vs-rich-paul': 'adele-and-rich-paul',
  'cardi-b-vs-offset': 'cardi-b-and-offset',
  'jennifer-lopez-vs-ben-affleck': 'jennifer-lopez-and-ben-affleck',
  'brad-pitt-vs-angelina-jolie': 'brad-pitt-and-angelina-jolie',
  'brad-pitt-vs-jennifer-aniston': 'jennifer-aniston-and-brad-pitt',
  'princess-diana-vs-prince-charles': 'princess-diana-and-prince-charles',
  'marilyn-monroe-vs-joe-dimaggio': 'marilyn-monroe-and-joe-dimaggio',
  'marilyn-monroe-vs-arthur-miller': 'marilyn-monroe-and-arthur-miller',
  'elizabeth-taylor-vs-richard-burton': 'elizabeth-taylor-and-richard-burton',
  'johnny-cash-vs-june-carter-cash': 'johnny-cash-and-june-carter-cash',
  'paul-newman-vs-joanne-woodward': 'paul-newman-and-joanne-woodward',
  'lucille-ball-vs-desi-arnaz': 'lucille-ball-and-desi-arnaz',
  'john-lennon-vs-yoko-ono': 'john-lennon-and-yoko-ono',
  'ryan-gosling-vs-eva-mendes': 'ryan-gosling-and-eva-mendes',
  'justin-timberlake-vs-jessica-biel': 'justin-timberlake-and-jessica-biel',
  'julia-roberts-vs-danny-moder': 'julia-roberts-and-danny-moder',
  'steph-curry-vs-ayesha-curry': 'steph-and-ayesha-curry',
  'patrick-mahomes-vs-brittany-mahomes': 'patrick-and-brittany-mahomes',
  'lebron-james-vs-savannah-james': 'lebron-and-savannah-james',
  'dwyane-wade-vs-gabrielle-union': 'dwyane-wade-and-gabrielle-union',
  'serena-williams-vs-alexis-ohanian': 'serena-williams-and-alexis-ohanian',
  'lionel-messi-vs-antonela-roccuzzo': 'lionel-messi-and-antonela-roccuzzo',
  'cristiano-ronaldo-vs-georgina-rodriguez': 'cristiano-ronaldo-and-georgina-rodriguez',
  'simone-biles-vs-jonathan-owens': 'simone-biles-and-jonathan-owens',
  'benedict-cumberbatch-vs-sophie-hunter': 'benedict-cumberbatch-and-sophie-hunter',
  'chris-martin-vs-dakota-johnson': 'chris-martin-and-dakota-johnson',
  'gwyneth-paltrow-vs-brad-falchuk': 'gwyneth-paltrow-and-brad-falchuk',
  'kanye-west-vs-bianca-censori': 'kanye-west-and-bianca-censori',
  'ellen-degeners-vs-portia-de-rossi': 'ellen-degeners-and-portia-de-rossi',
  'oprah-winfrey-vs-stedman-graham': 'oprah-and-stedman-graham',
  'king-charles-iii-vs-camilla-queen-consort': 'king-charles-and-camilla',
  'roger-federer-vs-mirka-federer': 'roger-federer-and-mirka-federer',
  'rafael-nadal-vs-xisca-perello': 'rafael-nadal-and-xisca-perello',
  'sonny-bono-vs-cher': 'sonny-and-cher',
  'elvis-presley-vs-priscilla-presley': 'elvis-and-priscilla-presley',
  'john-f-kennedy-vs-jackie-kennedy': 'jfk-and-jackie-kennedy',
  'paul-mccartney-vs-linda-mccartney': 'paul-mccartney-and-linda-mccartney',
  'kurt-cobain-vs-courtney-love': 'kurt-cobain-and-courtney-love',
  'martin-luther-king-jr-vs-coretta-scott-king': 'martin-luther-king-and-coretta-scott-king',
  'tom-hanks-vs-rita-wilson': 'tom-hanks-and-rita-wilson',
  'zoe-saldana-vs-marco-perego': 'zoe-saldana-and-marco-perego',
  'chip-gaines-vs-joanna-gaines': 'chip-and-joanna-gaines',
  'blake-shelton-vs-gwen-stefani': 'blake-shelton-and-gwen-stefani',
  'idris-elba-vs-sabrina-dhowre': 'idris-elba-and-sabrina-dhowre',
  'kevin-hart-vs-eniko-hart': 'kevin-hart-and-eniko-hart',
  'tina-fey-vs-jeff-richmond': 'tina-fey-and-jeff-richmond',
  'sarah-jessica-parker-vs-matthew-broderick': 'sarah-jessica-parker-and-matthew-broderick',
  'will-smith-vs-jada-pinkett-smith': 'will-smith-and-jada-pinkett-smith',
  'tom-brady-vs-gisele-bundchen': 'tom-brady-and-gisele-bundchen',
  'garth-brooks-vs-trisha-yearwood': 'garth-brooks-and-trisha-yearwood',
  'bill-clinton-vs-hillary-clinton': 'bill-clinton-and-hillary-clinton',
  'ronald-reagan-vs-nancy-reagan': 'ronald-reagan-and-nancy-reagan',
  'jimmy-carter-vs-rosalynn-carter': 'jimmy-carter-and-rosalynn-carter',
  'humphrey-bogart-vs-lauren-bacall': 'humphrey-bogart-and-lauren-bacall',
  'spencer-tracy-vs-katharine-hepburn': 'spencer-tracy-and-katharine-hepburn',
  'zendaya-vs-tom-holland': 'zendaya-and-tom-holland',
  'kendall-jenner-vs-jacob-elordi': 'kendall-jenner-and-jacob-elordi',
  'kylie-jenner-vs-timothee-chalamet': 'kylie-jenner-and-timothee-chalamet',
  'megan-fox-vs-machine-gun-kelly': 'megan-fox-and-machine-gun-kelly',
  'harry-styles-vs-olivia-wilde': 'harry-styles-and-olivia-wilde',
  'sabrina-carpenter-vs-barry-keoghan': 'sabrina-carpenter-and-barry-keoghan',
  'miley-cyrus-vs-liam-hemsworth': 'miley-cyrus-and-liam-hemsworth',
  'ariana-grande-vs-pete-davidson': 'ariana-grande-and-pete-davidson',
  'khloe-kardashian-vs-tristan-thompson': 'khloe-kardashian-and-tristan-thompson',
  'shawn-mendes-vs-camila-cabello': 'shawn-mendes-and-camila-cabello',
  'joe-jonas-vs-sophie-turner': 'joe-jonas-and-sophie-turner',
  'gigi-hadid-vs-zayn-malik': 'gigi-hadid-and-zayn-malik',
  'kim-kardashian-vs-lewis-hamilton': 'kim-kardashian-and-lewis-hamilton',
  'kim-kardashian-vs-kanye-west': 'kim-kardashian-and-kanye-west',
  'kim-kardashian-vs-pete-davidson': 'kim-kardashian-and-pete-davidson',
  'maya-hawke-vs-christian-lee-hutson': 'maya-hawke-and-christian-lee-hutson',
  'aja-wilson-vs-bam-adebayo': 'aja-wilson-and-bam-adebayo',
  'kaia-gerber-vs-lewis-pullman': 'kaia-gerber-and-lewis-pullman',
  'madeleine-petsch-vs-tyga': 'madeleine-petsch-and-tyga',
  'venus-williams-vs-andrea-preti': 'venus-williams-and-andrea-preti',
}

export function coupleHref(slug1: string, slug2: string): string {
  const compareSlug = `${slug1}-vs-${slug2}`
  const love = COUPLE_LOVE_ARTICLES[compareSlug]
  return love && loveLive(love) ? `/love/${love}` : `/celebrity-birth-charts/compare/${compareSlug}`
}
