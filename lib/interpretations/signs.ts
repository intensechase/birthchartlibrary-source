// Sign facts. The sign texts (description, mythology, inLove, shadow) are database rows since 12/11
// (sign_info; lib/content/hubs.ts). Restore the old code copy: git show hub-texts-pre-move:lib/interpretations/signs.ts
export const SIGNS: Record<
  string,
  {
    symbol: string;
    element: string;
    modality: string;
    ruledBy: string;
    // keywords: the sign_info main row's keywords column since 12/11 (lib/content/hubs.ts)
    // description, mythology, inLove, shadow: database rows since 12/11 (lib/content/hubs.ts)
  }
> = {
  Aries: {
    symbol: '♈︎',
    element: 'Fire',
    modality: 'Cardinal',
    ruledBy: 'Mars',
  },
  Taurus: {
    symbol: '♉︎',
    element: 'Earth',
    modality: 'Fixed',
    ruledBy: 'Venus',
  },
  Gemini: {
    symbol: '♊︎',
    element: 'Air',
    modality: 'Mutable',
    ruledBy: 'Mercury',
  },
  Cancer: {
    symbol: '♋︎',
    element: 'Water',
    modality: 'Cardinal',
    ruledBy: 'Moon',
  },
  Leo: {
    symbol: '♌︎',
    element: 'Fire',
    modality: 'Fixed',
    ruledBy: 'Sun',
  },
  Virgo: {
    symbol: '♍︎',
    element: 'Earth',
    modality: 'Mutable',
    ruledBy: 'Mercury',
  },
  Libra: {
    symbol: '♎︎',
    element: 'Air',
    modality: 'Cardinal',
    ruledBy: 'Venus',
  },
  Scorpio: {
    symbol: '♏︎',
    element: 'Water',
    modality: 'Fixed',
    ruledBy: 'Mars (traditional), Pluto (modern)',
  },
  Sagittarius: {
    symbol: '♐︎',
    element: 'Fire',
    modality: 'Mutable',
    ruledBy: 'Jupiter',
  },
  Capricorn: {
    symbol: '♑︎',
    element: 'Earth',
    modality: 'Cardinal',
    ruledBy: 'Saturn',
  },
  Aquarius: {
    symbol: '♒︎',
    element: 'Air',
    modality: 'Fixed',
    ruledBy: 'Saturn (traditional), Uranus (modern)',
  },
  Pisces: {
    symbol: '♓︎',
    element: 'Water',
    modality: 'Mutable',
    ruledBy: 'Jupiter (traditional), Neptune (modern)',
  },
};
