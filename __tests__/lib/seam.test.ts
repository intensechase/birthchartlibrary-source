import { seamProblems } from '@/lib/style-marks'

describe('bio seam (STYLE.md section 5)', () => {
  it('flags a second paragraph that points back to the lead', () => {
    expect(seamProblems('Lead about a restless childhood.\n\nThat tension sits at the top of his chart.')).toHaveLength(1)
    expect(seamProblems('<p>Lead.</p><p>So she argued.</p>')).toHaveLength(1)
  })
  it('passes openers with their own subject, and pronouns', () => {
    expect(seamProblems('Lead.\n\nThe restlessness of that childhood sits at the top of his chart.')).toEqual([])
    expect(seamProblems('Lead.\n\nShe was born in Boston.')).toEqual([])
    expect(seamProblems('One paragraph only.')).toEqual([])
    expect(seamProblems('Lead.\n\nThomas grew up in Oakland.')).toEqual([]) // "Th" names are not "That"/"This"
  })
})
