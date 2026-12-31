'use client'

import { useState } from 'react'
import { CONTACT_MAX, CONTACT_TOPICS } from '@/lib/contact-topics'

export default function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', topic: '', message: '', website: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (state === 'sending') return
    setState('sending'); setError('')
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (r.ok) { setState('sent'); return }
      const d = await r.json().catch(() => null)
      setError(d?.error || 'Your message didn’t go through.')
    } catch {
      setError('Your message didn’t go through. Check your connection and try again.')
    }
    setState('idle') // what they wrote stays in the form
  }

  if (state === 'sent') {
    return (
      <div className="card text-center py-10" role="status">
        <div className="text-4xl mb-4" aria-hidden="true">✦</div>
        <p className="font-semibold text-lg mb-2">Message sent</p>
        <p className="text-slate-500 text-sm">Thank you. We&apos;ll reply to {form.email.trim()} as soon as we can.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-4">
      <div>
        <label htmlFor="contact-name" className="block text-sm mb-1 text-slate-500">Your name</label>
        <input id="contact-name" name="name" required maxLength={100} autoComplete="name" value={form.name} onChange={handleChange} className="input" placeholder="Jane Smith" />
      </div>
      <div>
        <label htmlFor="contact-email" className="block text-sm mb-1 text-slate-500">Email address</label>
        <input id="contact-email" type="email" name="email" required autoComplete="email" autoCapitalize="none" autoCorrect="off" inputMode="email" value={form.email} onChange={handleChange} className="input" placeholder="you@example.com" />
      </div>
      <div>
        <label htmlFor="contact-topic" className="block text-sm mb-1 text-slate-500">Subject</label>
        <select id="contact-topic" name="topic" value={form.topic} onChange={handleChange} className="input">
          <option value="">Select a topic</option>
          {CONTACT_TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="contact-message" className="block text-sm mb-1 text-slate-500">Message</label>
        <textarea
          id="contact-message"
          name="message"
          required
          maxLength={CONTACT_MAX}
          value={form.message}
          onChange={handleChange}
          className="input min-h-32 resize-y"
          placeholder="Tell us what&apos;s on your mind..."
        />
      </div>
      {/* Hidden from people; only scripts fill it in (pages/api/contact.ts). */}
      <div style={{ position: 'absolute', left: -9999 }} aria-hidden="true">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={handleChange} /></label>
      </div>
      {error ? <p role="alert" className="text-sm">{error} You can also write to <a href="mailto:librarian@birthchartlibrary.com" className="underline">librarian@birthchartlibrary.com</a>.</p> : null}
      <button type="submit" disabled={state === 'sending'} className="btn-primary w-full">{state === 'sending' ? 'Sending…' : 'Send message'}</button>
    </form>
  )
}
