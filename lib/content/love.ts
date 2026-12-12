// SERVER ONLY. The love articles (/love/<slug>), from site_texts kind 'love' (moved from lib/love-articles.ts
// 12/11; plan docs/site/2026-12-11-agpl-plan.md). Short titles for share images stay generated in
// lib/share/love-titles.ts (scripts/build-love-titles.ts reads the database).
import { siteTexts } from '@/lib/content/site-texts'

export interface LoveSection {
  heading?: string
  paragraphs?: string[]
  bullets?: string[]
  signBullets?: Array<{ sign: string; text: string }>
  callout?: string
}

export interface Article {
  title: string
  description: string
  publishDate: string
  readTime: string
  category: 'couple' | 'sign' | 'guide'
  intro: string
  sign1?: string
  sign2?: string
  compatLink?: string
  sections: LoveSection[]
  faqs?: { question: string; answer: string }[]
  related?: string[]
}

/** Every love article, slug -> article. */
export const loveArticles = () => siteTexts<Article>('love')
