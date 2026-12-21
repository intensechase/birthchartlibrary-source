import Head from 'next/head'
import { GetStaticProps } from 'next'
import RedesignBornToday from '@/components/redesign/BornTodayPage'
import type { HomePerson } from '@/lib/redesign/home-view'

interface Celebrity {
  name: string
  slug: string
  birth_date: string
  birth_city: string
  category: string | null
  image_url: string | null
  sun_sign: string | null
  moon_sign: string | null
  rising_sign: string | null
}

interface Props {
  celebrities: Celebrity[]
  dateStr: string
  people: HomePerson[]
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const now = new Date()

  const dateStr = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/New_York' })

  // Stage 'library': today's birthdays as person cards, the week filling in.
  const { buildHomeView } = await import('@/lib/redesign/home-view')
  const home = await buildHomeView(now)
  return { props: { celebrities: [], dateStr, people: home.weekAll }, revalidate: 3600 }
}

export default function BornTodayPage({ celebrities, dateStr, people }: Props) {
  return (
    <>
      <Head>
        <title>Born Today: Celebrity Birthdays</title>
        <meta name="description" content="See which celebrities and famous people were born on today's date. Explore their birth charts, Sun signs, and astrological profiles." />
      </Head>
      <main className="rdp"><RedesignBornToday dateLabel={dateStr} people={people} /></main>
    </>
  )
}
