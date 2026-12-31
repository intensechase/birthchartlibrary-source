// SERVER ONLY. How many members come back to their own chart (owner 12/30): one row a member a day, read only as totals,
// deleted after 90 days (/privacy says so). Table: migration 0030. Written by /api/tally, so the owner, marked accounts,
// and readers who declined cookies are never in it.
import { query, queryOne } from '@/lib/db'

const TODAY = `(now() AT TIME ZONE 'America/Boise')::date`

export async function countMemberDay(userId: string): Promise<void> {
  if (process.env.NODE_ENV === 'development') return
  try { await query(`INSERT INTO member_days (user_id, day) VALUES ($1, ${TODAY}) ON CONFLICT DO NOTHING`, [userId]) }
  catch (e) { console.error('member days', e instanceof Error ? e.message : e) }
}

export const forgetOldMemberDays = () => query(`DELETE FROM member_days WHERE day <= ${TODAY} - 90`)

export interface MemberOpens { members: number; d7: number; d30: number; d90: number; regulars: number }
/** Different members in the last 7, 30, and 90 days, and those who came on two or more days of the last 30. Null when it can't be read. */
export async function memberOpens(): Promise<MemberOpens | null> {
  try {
    return await queryOne<MemberOpens>(
      `SELECT (SELECT count(*)::int FROM profiles WHERE NOT uncounted AND NOT coalesce(is_admin, false)) AS members,
              count(*) FILTER (WHERE last > ${TODAY} - 7)::int AS d7, count(*) FILTER (WHERE last > ${TODAY} - 30)::int AS d30,
              count(*)::int AS d90, count(*) FILTER (WHERE month >= 2)::int AS regulars
         FROM (SELECT max(day) AS last, count(*) FILTER (WHERE day > ${TODAY} - 30) AS month
                 FROM member_days WHERE day > ${TODAY} - 90 GROUP BY user_id) m`, [])
  } catch (e) { console.error('member days not read', e instanceof Error ? e.message : e); return null }
}
