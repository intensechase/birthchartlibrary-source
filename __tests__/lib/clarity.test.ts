import fs from 'fs'
import path from 'path'
import { canRecord } from '@/lib/clarity'
import { LEVELS } from '@/lib/learn-path'

describe('which pages Clarity may record', () => {
  it('records every lesson and the course page', () => {
    const lessons = LEVELS.flatMap(l => l.lessons.map(x => x.href))
    expect(lessons.length).toBeGreaterThan(0)
    expect(lessons.filter(h => !canRecord(h))).toEqual([])
    expect(canRecord('/start')).toBe(true)
    expect(canRecord('/blog/the-big-three?from=home#top')).toBe(true)
  })

  it.each([
    '/birth-chart', '/birth-chart/123', '/birth-chart/123/edit', '/synastry/abc123', '/calculators', '/calculators/synastry',
    '/calculators/rising-sign?chart=1', '/calculators/saturn-return', '/celebrity-match', '/born-today', '/born-on/july-6',
    '/account', '/account/settings', '/admin', '/admin/stats', '/login', '/signup', '/forgot-password', '/reset-password?token=x',
    '/verify-email?token=x', '/email-off', '/unsubscribed', '/course?confirm=x', '/search?q=sarah', '/contact', '/embed/birth-chart',
  ])('never records %s', url => { expect(canRecord(url)).toBe(false) })

  // A reader can set a birthday with buttons, menus, or by dragging the drawing, so the mark goes on the whole part.
  it('every part that asks for a birthday is marked as a whole', () => {
    const dir = path.join(process.cwd(), 'components/redesign')
    const asks = /aria-label="(Birth (month|year|day|date|time)|Month of birth|Year of birth|Birthday|Month)"/
    const notTheReader = ['ReturnHouses.tsx'] // Frida Kahlo's birthdays
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.tsx') && !notTheReader.includes(f)).filter(f => asks.test(fs.readFileSync(path.join(dir, f), 'utf8')))
    expect(files).toEqual(expect.arrayContaining(['NodeFinder.tsx', 'LilithFinder.tsx', 'OuterSigns.tsx', 'TwoZodiacs.tsx', 'LibrarySearch.tsx']))
    expect(files.filter(f => !/<(section|div|form) data-birth/.test(fs.readFileSync(path.join(dir, f), 'utf8')))).toEqual([])
  })

  it('leaves out a page nobody has listed', () => {
    expect(canRecord('/brand-new-page')).toBe(false)
    expect(canRecord('/startling')).toBe(false)
  })

  it('no recorded page is one of the pages that asks for a birth date or shows the reader their own chart', () => {
    const root = path.join(process.cwd(), 'pages')
    const files = (fs.readdirSync(root, { recursive: true }) as string[]).map(f => f.replace(/\\/g, '/')).filter(f => f.endsWith('.tsx') && !/^(_|api\/)/.test(f))
    const bad = files.filter(f => {
      const url = '/' + f.replace(/\.tsx$/, '').replace(/(^|\/)index$/, '')
      return canRecord(url) && /MineForm|readKept|readTab|\/api\/my-chart|\/api\/user-charts/.test(fs.readFileSync(path.join(root, f), 'utf8'))
    })
    expect(bad).toEqual([])
  })
})
