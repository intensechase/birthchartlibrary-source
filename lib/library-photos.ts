// Photos for charts without a written profile: Wikimedia Commons, free licenses only, each one looked at and cropped by hand (owner 12/30/2026).
// The files are public/library-photos/<slug>.jpg; every credit is on /photo-credits. To take one down, delete its line and its file.
export interface LibraryPhoto { slug: string; name: string; author: string | null; license: string; licenseUrl: string | null; filePage: string }

export const LIBRARY_PHOTOS: LibraryPhoto[] = [
  {"slug":"alan-leo","name":"Alan Leo","author":null,"license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:AlanLeo.jpg"},
  {"slug":"dane-rudhyar","name":"Dane Rudhyar","author":"The Library of Congress","license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:Dane_Rudhyar.jpg"},
  {"slug":"david-frawley","name":"David Frawley","author":"Indiamahesh","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0","filePage":"https://commons.wikimedia.org/wiki/File:David_Frawley.jpg"},
  {"slug":"gavin-arthur","name":"Gavin Arthur","author":null,"license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:Chester_Alan_(%22Gavin%22)_Arthur.jpg"},
  {"slug":"jackie-stallone","name":"Jackie Stallone","author":"Steve Nimmons from London, United Kingdom","license":"CC BY 2.0","licenseUrl":"https://creativecommons.org/licenses/by/2.0","filePage":"https://commons.wikimedia.org/wiki/File:Jackie_Stallone.jpg"},
  {"slug":"johannes-kepler","name":"Johannes Kepler","author":"August Köhler","license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:JKepler.jpg"},
  {"slug":"john-aubrey","name":"John Aubrey","author":null,"license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:John_Aubrey.jpg"},
  {"slug":"liz-greene","name":"Liz Greene","author":"Alois Treindl, Switzerland","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0","filePage":"https://commons.wikimedia.org/wiki/File:Liz_greene_may_2006.jpg"},
  {"slug":"marc-edmund-jones","name":"Marc Edmund Jones","author":null,"license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:Marc_Edmund_Jones_001.jpg"},
  {"slug":"michael-erlewine","name":"Michael Erlewine","author":"Michael Erlewine","license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:MichaelErlewine.jpg"},
  {"slug":"moina-mathers","name":"Moina Mathers","author":null,"license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:Picture_of_Moina_Mathers_from_her_performance_in_the_Rites_of_Isis_in_Paris.jpg"},
  {"slug":"richard-tarnas","name":"Richard Tarnas","author":"Ginaloganphotography","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0","filePage":"https://commons.wikimedia.org/wiki/File:Richard_Tarnas_headshot_2017.jpg"},
  {"slug":"robert-hand","name":"Robert Hand","author":"Crawaaron","license":"CC BY 3.0","licenseUrl":"https://creativecommons.org/licenses/by/3.0","filePage":"https://commons.wikimedia.org/wiki/File:Astrologer_Robert_Hand.jpg"},
  {"slug":"sophia-brahe","name":"Sophia Brahe","author":null,"license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:Sophie_Brahe_portrait.jpg"},
  {"slug":"tommaso-campanella","name":"Tommaso Campanella","author":"Francesco Cozza","license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:Cozza_Tommaso_Campanella.jpg"},
  {"slug":"william-lilly","name":"William Lilly","author":null,"license":"Public domain","licenseUrl":null,"filePage":"https://commons.wikimedia.org/wiki/File:William_Lilly.jpg"},
]

const SLUGS = new Set(LIBRARY_PHOTOS.map(p => p.slug))
export const hasLibraryPhoto = (slug: string) => SLUGS.has(slug)
