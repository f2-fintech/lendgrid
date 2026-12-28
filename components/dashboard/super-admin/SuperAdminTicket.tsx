"use client"

import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowUpRight, CalendarDays, ExternalLink, FileText, Mic, Paperclip, RefreshCw, X } from 'lucide-react'
import { useAdminTicket, type AdminTicket } from '@/hooks/use-admin-applications'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 })
const money = (value: string | number | null) => value != null && value !== '' && Number.isFinite(Number(value))
  ? currency.format(Number(value)) : '—'
export function applicationDate(value: string | null, fallback = '—') {
  const day = value?.slice(0, 10)
  if (!day || !/^[1-9]\d{3}-\d\d-\d\d$/.test(day) || !Number.isFinite(Date.parse(day))) return fallback
  return day.split('-').reverse().join('/')
}

// OMS stores tenure in years and shows terms up to five years in months.
export function formatTenure(value: number | null) {
  const years = Number(value)
  if (!Number.isFinite(years) || years <= 0) return '—'
  return years > 5 ? years.toFixed(1) + ' years' : Number((years * 12).toFixed(2)) + ' months'
}

// The OMS work log uses eight-hour days.
function minutes(value: string | null) {
  let total = 0
  for (const [, amount, unit] of (value || '').matchAll(/(\d+)\s*([dhm])/gi)) {
    total += Number(amount) * (unit.toLowerCase() === 'd' ? 480 : unit.toLowerCase() === 'h' ? 60 : 1)
  }
  return total
}

function TimeTracking({ ticket }: { ticket: AdminTicket }) {
  const estimate = minutes(ticket.originalEstimate)
  const total = ticket.workLog.reduce((sum, entry) => sum + minutes(entry.timeSpent), 0)
  const spent = [Math.floor(total / 480) + 'd', Math.floor(total % 480 / 60) + 'h', total % 60 + 'm']
    .filter(part => !part.startsWith('0')).join(' ') || '0h'
  return (
    <div className="space-y-2 border-t pt-4">
      <h2 className="text-sm font-semibold">Time tracking</h2>
      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span>{spent} logged</span><span>Estimate · {ticket.originalEstimate || 'Not set'}</span>
      </div>
      {estimate > 0 && <progress aria-label="Time logged against estimate" className="h-2 w-full accent-primary" max={estimate} value={Math.min(estimate, total)} />}
      {estimate > 0 && total > estimate && <p className="text-xs text-amber-600 dark:text-amber-300">{Math.round((total / estimate - 1) * 100)}% over estimate</p>}
    </div>
  )
}
const timeFormat = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
})
const timestamp = (value: string) => value && Number.isFinite(Date.parse(value)) ? timeFormat.format(new Date(value)) : '—'
const pretty = (value?: string | null) => value && value !== 'null'
  ? value.replace(/_/g, ' ').replace(/\b[a-z]/g, s => s.toUpperCase()).replace(/\bAbnd\b/g, 'ABND') : '—'
const staff = (item: { author: string | null; userId: number }) => item.author || (item.userId ? 'User #' + item.userId : 'OMS')
const heading = 'text-base font-semibold tracking-tight'
const muted = 'text-xs text-muted-foreground'
const linkStyle = 'inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline'

export function SourceBadge({ value }: { value: string | null }) {
  const source = value?.trim().toUpperCase()
  if (!source || source === 'NULL' || source === 'NO SOURCE') return <span className="text-muted-foreground">—</span>
  const tone = source === 'WEBSITE' ? 'border-blue-500/30 bg-blue-500/10 text-blue-800 dark:text-blue-300'
    : source === 'LENDGRID' ? 'border-purple-500/30 bg-purple-500/10 text-purple-800 dark:text-purple-300'
    : source === 'OMS' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
    : 'border-border bg-muted text-muted-foreground'
  return (
    <span className={'inline-block rounded border px-2 py-0.5 text-[11px] font-bold tracking-wide ' + tone}>
      {source}
    </span>
  )
}

export function StatusBadge({ value }: { value: string | null }) {
  const key = value?.trim().toLowerCase().replace(/_/g, ' ')
  const tone = !key ? 'bg-muted text-muted-foreground'
    : ['disbursed', 'approved'].includes(key) ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : ['drop', 'rejected', 'abnd'].includes(key) ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
    : ['hold', 'pendency in file', 'under credit review', 'carry forward'].includes(key) ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
    : 'bg-blue-fixed-light/15 text-blue-fixed-hover dark:text-[#93c5fd]'
  return (
    <span className={'inline-flex max-w-full items-center gap-2 rounded-xl px-2.5 py-1 text-xs font-semibold ' + tone}>
      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      {key ? pretty(key) : 'Not set'}
    </span>
  )
}

type Fields = [string, ReactNode][]
function Details({ fields, single = false }: { fields: Fields; single?: boolean }) {
  return (
    <dl className={'grid gap-x-6 gap-y-5 ' + (single ? '' : 'sm:grid-cols-2')}>
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt>
          <dd className="break-words text-sm font-semibold [overflow-wrap:anywhere]">{value == null || value === '' ? '—' : value}</dd>
        </div>
      ))}
    </dl>
  )
}

// Never render arbitrary URL schemes or markup from OMS notes.
function mediaUrl(raw: string | null) {
  if (!raw) return null
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

function Attachment({ raw, title }: { raw: string | null; title: string }) {
  const [preview, setPreview] = useState(false)
  const url = mediaUrl(raw)
  if (!url) return <span className={muted}>File unavailable</span>
  const image = /\.(png|jpeg|jpg|webp|gif|avif)$/i.test(new URL(url).pathname)
  const open = (
    <a href={url} target="_blank" rel="noopener noreferrer" className={linkStyle} aria-label={'Open ' + title + ' in a new tab'}>
      Open <ExternalLink className="h-3.5 w-3.5" />
    </a>
  )
  if (!image) return open
  return (
    <>
      <button type="button" className={linkStyle} onClick={() => setPreview(true)} aria-label={'Preview ' + title}>Preview</button>
      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent aria-describedby={undefined} className="w-[95vw] max-w-4xl bg-background p-4">
          <div className="flex items-center gap-3">
            <DialogTitle className="min-w-0 flex-1 break-words">{title}</DialogTitle>
            {open}
            <Button variant="ghost" size="icon" onClick={() => setPreview(false)} aria-label="Close preview"><X className="h-4 w-4" /></Button>
          </div>
          <img src={url} alt={title} referrerPolicy="no-referrer" className="mx-auto max-h-[75vh] max-w-full object-contain" />
        </DialogContent>
      </Dialog>
    </>
  )
}

function Files({ ticket }: { ticket: AdminTicket }) {
  const notes = [...ticket.voiceNotes]
  if (ticket.voiceUrl && !notes.some(n => n.url === ticket.voiceUrl)) {
    notes.push({ id: -1, url: ticket.voiceUrl, createdAt: ticket.createdAt, author: 'Original recording', userId: 0 })
  }
  return (
    <Card className="grid min-w-0 gap-6 p-5 xl:grid-cols-2">
      <section className="min-w-0">
        <h2 className={heading + ' flex items-center gap-2'}><Paperclip className="h-4 w-4" />Customer documents ({ticket.documents.length})</h2>
        <ul className="mt-3 max-h-80 divide-y overflow-y-auto pr-2">
          {ticket.documents.map(doc => (
            <li key={doc.id} className="flex items-center gap-3 py-3">
              <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium">{pretty(doc.type)}</p>
                <p className={muted}>{timestamp(doc.createdAt)}
                  {!!doc.applicationId && doc.applicationId !== ticket.applicationId && ' · Other application'}
                </p>
              </div>
              <Attachment raw={doc.url} title={pretty(doc.type)} />
            </li>
          ))}
        </ul>
        {!ticket.documents.length && <p className={muted}>No customer documents.</p>}
      </section>
      <section className="min-w-0">
        <h2 className={heading + ' flex items-center gap-2'}><Mic className="h-4 w-4" />Voice notes ({notes.length})</h2>
        <ul className="mt-3 max-h-80 space-y-4 overflow-y-auto">
          {notes.map(note => {
            const src = mediaUrl(note.url)
            return (
              <li key={note.id}>
                <p className="mb-2 text-sm font-medium">{staff(note)} <span className={muted}> · {timestamp(note.createdAt)}</span></p>
                {src ? <audio controls preload="none" src={src} aria-label={'Voice note by ' + staff(note)} className="w-full" />
                  : <span className={muted}>Recording unavailable</span>}
              </li>
            )
          })}
        </ul>
        {!notes.length && <p className={muted}>No voice notes.</p>}
      </section>
    </Card>
  )
}

function Activity({ ticket: t }: { ticket: AdminTicket }) {
  const groups = [
    ['Comments', t.comments.length], ['History', t.history.length],
    ['Work log', t.workLog.length], ['Loan tracking', t.tracking.length],
  ] as const
  const event = (item: { id: number; createdAt: string }, title: string, body: ReactNode) => (
    <li className="relative border-l border-border pb-5 pl-5 last:pb-0" key={item.id}>
      <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-card" />
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <span className="text-sm font-semibold">{title}</span>
        <time className={muted}>{timestamp(item.createdAt)}</time>
      </div>
      <div className="mt-1.5 whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">{body}</div>
    </li>
  )
  return (
    <Card className="min-w-0 p-5">
      <h2 className={heading}>Activity</h2>
      <Tabs defaultValue="Comments" className="mt-4">
        <TabsList aria-label="Ticket activity" className="h-auto max-w-full flex-wrap justify-start gap-1">
          {groups.map(([title, count]) => <TabsTrigger key={title} value={title}>{title} ({count})</TabsTrigger>)}
        </TabsList>
        {groups.map(([title, count]) => (
          <TabsContent key={title} value={title} className="pt-3">
            {!count ? <p className="py-4 text-sm text-muted-foreground">No {title.toLowerCase()} yet.</p> : (
              <ol className="ml-1.5">
                {title === 'Comments' && t.comments.map(c => event(c, staff(c), <>
                  {c.comment}
                  {c.attachment && <div className="mt-2 flex items-center gap-2"><Paperclip className="h-4 w-4" /> Attachment <Attachment raw={c.attachment} title="comment attachment" /></div>}
                </>))}
                {title === 'History' && t.history.map(h => event(h, 'Ticket update', h.action?.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')))}
                {title === 'Work log' && t.workLog.map(w => event(w, staff(w) + ' · ' + w.timeSpent, w.description))}
                {title === 'Loan tracking' && t.tracking.map(l => event(l, 'Loan status', <StatusBadge value={l.status} />))}
              </ol>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </Card>
  )
}

function TicketBody({ ticket: t }: { ticket: AdminTicket }) {
  const coApplicant: Fields = [
    ['Name', t.coName], ['Contact', t.coContact], ['Email', t.coEmail],
    ["Mother's name", t.coMother], ['Relationship', t.coRelation], ['Employment', t.coEmployment],
  ]
  const amounts: Fields = [
    ['Approved on', applicationDate(t.approvedAt, '')], ['Approved amount', t.approvedAmount != null && money(t.approvedAmount)],
    ['Disbursed on', applicationDate(t.disbursedAt, '')], ['Disbursed amount', t.disbursedAmount != null && money(t.disbursedAmount)],
    ['Gross disbursed', t.grossAmount != null && money(t.grossAmount)], ['Net disbursed', t.netAmount != null && money(t.netAmount)],
    ['ABND date', applicationDate(t.abndAt, '')], ['ABND amount', t.abndAmount != null && money(t.abndAmount)],
    ['Cashback', t.cashbackAmount != null && money(t.cashbackAmount)], ['Fixed commission', t.commission != null && t.commission + '%'],
  ]
  const recorded = amounts.filter(([, value]) => !!value)
  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
      <Card className="min-w-0 space-y-6 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-primary sm:text-2xl">Ticket F2FIN-{t.ticketId}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Application #{t.applicationNumber || t.applicationId} · {t.isPicked ? 'Picked' : 'Unpicked'}</p>
          </div>
          <a className={linkStyle} href={'https://admin-f2fintech.netlify.app/ticket/' + t.ticketId} target="_blank" rel="noopener noreferrer">
            Open in OMS <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
        <div className="rounded-xl border border-border p-4 sm:p-6">
          <Details fields={[
            ['Name', t.customerName], ['Contact', t.customerContact], ['Email', t.customerEmail], ['Designation', pretty(t.customerDesignation)],
            ['Location', [t.customerLocation, t.customerState].filter(Boolean).join(', ')], ['Amount', money(t.applicationAmount)],
            ['Tenure', formatTenure(t.applicationTenure)], ['Application date', applicationDate(t.applicationDate)],
            ['Loan provider', t.applicationProvider], ['Loan category', pretty(t.loanCategory)],
            ['Loan type', pretty(t.loanType)], ['Lead type', pretty(t.leadType)],
          ]} />
          <div className="mt-6 border-t pt-6">
            <Details fields={[
              ['Expected decision', applicationDate(t.dueDate, 'Not set')], ['Source', <SourceBadge value={t.source} />],
              ['Company / aggregator', t.companyName || (t.companyId ? 'Company #' + t.companyId : 'Unassigned')],
              ['Applied by', t.appliedByName || (t.appliedBy ? 'User #' + t.appliedBy : '—')],
              ['Manager', t.manager], ['Case type', pretty(t.caseType)],
            ]} />
          </div>
        </div>
        {coApplicant.some(([, value]) => !!value) && <section><h2 className={heading + ' mb-4'}>Co-applicant</h2><Details fields={coApplicant} /></section>}
        {recorded.length > 0 && <section><h2 className={heading + ' mb-4'}>Approval and disbursement</h2><Details fields={recorded} /></section>}
      </Card>
      <Card className="min-w-0 space-y-5 p-5 lg:col-start-2 lg:row-span-2 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300"><CalendarDays className="h-4 w-4" />Expected decision</h2>
          <p className="mt-2 text-lg font-semibold">{applicationDate(t.dueDate, 'Not set')}</p>
        </div>
        <div className="grid grid-cols-2 gap-4 border-b pb-5 lg:grid-cols-1">
          <div><h2 className="mb-2 text-sm font-semibold">File status</h2><StatusBadge value={t.fileStatus} /></div>
          <div><h2 className="mb-2 text-sm font-semibold">Loan status</h2><StatusBadge value={t.loanStatus} /></div>
        </div>
        <Details single fields={[
          ['Assignee', t.assignee || (t.assigneeId ? 'User #' + t.assigneeId : 'Unassigned')],
          ['Forwarded to', t.isForwarded ? t.forwardedTo : 'Not forwarded'],
          ['Forwarded by', t.forwardedBy],
          ['Created', timestamp(t.createdAt)], ['Last updated', timestamp(t.updatedAt)],
        ]} />
        <TimeTracking ticket={t} />
      </Card>
      <div className="min-w-0 space-y-5 lg:col-start-1">
        <Files ticket={t} />
        <Activity ticket={t} />
      </div>
    </div>
  )
}

export function SuperAdminTicket({ id, back }: { id: string; back: () => void }) {
  const valid = /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647
  const { data, error, isValidating, mutate } = useAdminTicket(valid ? Number(id) : null)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={back}><ArrowLeft className="mr-2 h-4 w-4" />Back to applications</Button>
        {valid && <Button variant="outline" size="sm" onClick={() => void mutate()} disabled={isValidating}>
          <RefreshCw className={'mr-2 h-4 w-4 ' + (isValidating ? 'animate-spin' : '')} /> Refresh
        </Button>}
      </div>
      {!valid ? <p role="alert">Invalid ticket number.</p> : error ? (
        <Card className="space-y-4 p-6" role="alert">
          <p>Could not load this ticket. It may have been archived, or your session may have expired.</p>
          <Button variant="outline" onClick={() => void mutate()}>Retry</Button>
        </Card>
      ) : !data ? <p role="status" className="p-6 text-muted-foreground">Loading ticket…</p> : <TicketBody ticket={data} />}
    </div>
  )
}
