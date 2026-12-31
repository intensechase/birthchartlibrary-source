import fs from 'fs'
import { hasLibraryPhoto, LIBRARY_PHOTOS } from '@/lib/library-photos'

describe('photos on charts without a written profile', () => {
  it('every photo has a file, a free license, and its Commons page; every file has a credit', () => {
    for (const p of LIBRARY_PHOTOS) {
      expect(fs.existsSync(`public/library-photos/${p.slug}.jpg`)).toBe(true)
      expect(p.license).toMatch(/^(Public domain|CC0|CC BY(-SA)? \d\.\d)$/)
      expect(p.filePage).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      if (p.license.startsWith('CC BY')) { expect(p.author).toBeTruthy(); expect(p.licenseUrl).toMatch(/^https:/) }
    }
    expect(fs.readdirSync('public/library-photos').sort()).toEqual(LIBRARY_PHOTOS.map(p => p.slug + '.jpg').sort())
    expect(hasLibraryPhoto('nobody')).toBe(false)
  })
  it('shows them all on /photo-credits', () => {
    expect(fs.readFileSync('pages/photo-credits.tsx', 'utf8')).toContain('...LIBRARY_PHOTOS.map(')
  })
})
