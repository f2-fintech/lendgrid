"use client"

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { endOfMonth, format, parseISO, subMonths } from 'date-fns'
import Link from 'next/link'
import { SuperAdminTicket, SourceBadge, StatusBadge, applicationDate, formatTenure } from './SuperAdminTicket'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ChevronRight, FileText, LayoutGrid, List, RefreshCw, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useAdminApplicationOptions, useAdminApplications, type AdminApplication, type ApplicationFilters } from '@/hooks/use-admin-applications'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { TablePagination } from '@/components/ui/pagination'
import { AggregatorTableScroll } from './AggregatorTableScroll'

const empty: ApplicationFilters = {
  source: '',
  companyId: '', appliedBy: '', loanType: '', loanStatus: '', fileStatus: '', leadType: '', pickup: '', search: '', startDate: '', endDate: '',
}
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 })
const amount = (row: AdminApplication) => row.applicationAmount == null ? '—' : rupees.format(Number(row.applicationAmount))
const date = (row: AdminApplication) => applicationDate(row.applicationDate)
const label = (value: string | null) => !value || value === 'null' ? '—' : value.replace(/_/g, ' ')
const company = (row: AdminApplication) => row.companyName || (row.companyId ? 'Company #' + row.companyId : 'Unassigned')
const employee = (row: AdminApplication) => row.appliedByName || (row.appliedBy ? 'User #' + row.appliedBy : '—')
const location = (row: AdminApplication) => [row.customerLocation, row.customerState].filter(Boolean).join(', ') || '—'
const appNo = (row: AdminApplication) => row.applicationNumber || row.applicationId
const filterGrid = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3'
const field = 'flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground'
const control = 'h-11 w-full min-w-0 max-w-full rounded-lg border border-border bg-background px-3 text-base sm:text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

// OMS filters use calendar dates, not UTC timestamps.
const indiaMonth = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' })
function currentMonth(now = new Date()) {
  const parts = indiaMonth.formatToParts(now)
  return parts.find(part => part.type === 'year')!.value + '-' + parts.find(part => part.type === 'month')!.value
}

function monthDates(month: string) {
  if (!month) return { startDate: '', endDate: '' }
  const startDate = month + '-01'
  return { startDate, endDate: format(endOfMonth(parseISO(startDate)), 'yyyy-MM-dd') }
}

function applicationPeriod(start: string, end: string) {
  if (!start && !end) return { month: '', label: 'All dates' }
  if (start.endsWith('-01') && end === monthDates(start.slice(0, 7)).endDate) {
    return { month: start.slice(0, 7), label: format(parseISO(start), 'MMMM yyyy') }
  }
  const label = !start ? 'Through ' + applicationDate(end)
    : !end ? 'From ' + applicationDate(start)
    : start === end ? applicationDate(start)
    : applicationDate(start) + ' – ' + applicationDate(end)
  return { month: 'custom', label }
}

function ApplicationDetails({ row, close }: { row: AdminApplication; close: () => void }) {
  const fields: [string, ReactNode][] = [
    ['Customer', row.customerName], ['Contact', row.customerContact],
    ['Email', row.customerEmail], ['Location', location(row)],
    ['Employment', label(row.customerDesignation)], ['Application date', date(row)],
    ['Company', company(row)], ['Applied by', employee(row)],
    ['Amount', amount(row)], ['Tenure', formatTenure(row.applicationTenure)],
    ['Loan type', label(row.loanType)], ['Category', label(row.loanCategory)],
    ['Lead type', label(row.leadType)], ['Provider', row.applicationProvider],
    ['Source', <SourceBadge value={row.source} />], ['Loan status', label(row.loanStatus)],
  ]
  return (
    <Dialog open onOpenChange={open => { if (!open) close() }}>
      <DialogContent className="max-h-[85dvh] w-[min(42rem,calc(100%-1.25rem))] max-w-2xl overflow-y-auto rounded-xl bg-background p-4 sm:p-6">
        <DialogHeader className="flex-row flex-wrap items-center">
          <DialogTitle className="min-w-0 [overflow-wrap:anywhere]">Application #{appNo(row)}</DialogTitle>
          <Button variant="ghost" size="sm" onClick={close}>Close</Button>
          <DialogDescription>{row.isPicked ? 'Picked' : 'Unpicked'} · {date(row)}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map(([key, value]) => (
            <div key={key} className="min-w-0 border-t border-border pt-2">
              <dt className="text-xs text-muted-foreground">{key}</dt>
              <dd className="mt-1 break-words text-sm font-medium">{value || '—'}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}

function ApplicationCard({ row, showDetails, ticketLink }: {
  row: AdminApplication
  showDetails: () => void
  ticketLink: ReactNode
}) {
  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-border bg-card text-sm shadow-sm [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 text-xs tabular-nums">
          <button className="py-1 font-semibold text-primary hover:underline" onClick={showDetails}>#{appNo(row)}</button>
          <span className="text-muted-foreground">{date(row)}</span>
        </div>
        <StatusBadge value={row.loanStatus} />
      </div>
      <div className="flex-1 space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <div className="min-w-0 flex-[1_1_9rem]">
            <h2 className="text-base font-semibold leading-snug">{row.customerName || '—'}</h2>
            <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">{row.customerContact || '—'}</p>
          </div>
          <div className="max-w-full">
            <p className="text-base font-semibold leading-snug tabular-nums">{amount(row)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{formatTenure(row.applicationTenure)}</p>
          </div>
        </div>
        <p className="capitalize">{label(row.loanType)} <span className="text-muted-foreground">· {row.applicationProvider || '—'}</span></p>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-2 text-xs [&_dt]:text-muted-foreground">
          <dt>Source</dt>
          <dd className="flex min-w-0 flex-wrap items-center gap-1.5">
            <SourceBadge value={row.source} />
            {(row.appliedByName || row.appliedBy) && <span>{employee(row)}</span>}
          </dd>
          <dt>Company</dt><dd>{row.directFreelancer ? 'Freelancer' : company(row)}</dd>
          <dt>File status</dt>
          <dd className="capitalize">{row.fileStatus || (row.ticketId ? 'Not set' : 'No ticket')} · {row.isPicked ? 'Picked' : 'Unpicked'}</dd>
        </dl>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-border px-3 py-1">
        <Button variant="ghost" className="h-11 px-2" onClick={showDetails} aria-label={'View application ' + appNo(row)}>
          <FileText className="mr-1.5 h-4 w-4" />Details
        </Button>
        {ticketLink}
      </div>
    </article>
  )
}

export function SuperAdminApplications() {
  const { role, loading } = useAuth('super_admin')
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const companyId = params.get('companyId') ?? ''
  const ticket = params.get('ticketId')
  const openedHere = useRef(false)
  const ticketHref = (id: number) => {
    const next = new URLSearchParams(params.toString())
    next.set('ticketId', String(id))
    return pathname + '?' + next.toString()
  }
  const invalidCompany = params.has('companyId') && (!/^[1-9]\d*$/.test(companyId) || Number(companyId) > 2147483647)
  const thisMonth = currentMonth()
  const [filters, setFilters] = useState(() => ({
    ...empty, ...monthDates(params.get('period') === 'all' ? '' : thisMonth),
  }))
  const period = applicationPeriod(filters.startDate, filters.endDate)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const tableTop = useRef<HTMLDivElement>(null)
  const allowed = !loading && role === 'super_admin'
  const [draft, setDraft] = useState<ApplicationFilters | null>(null)
  const closeFilters = useRef<HTMLButtonElement>(null)
  const [chosenView, setView] = useState<'cards' | 'list' | null>(null)
  const [wide, setWide] = useState(false)
  const view = chosenView ?? (wide ? 'list' : 'cards')
  useEffect(() => {
    const area = tableTop.current
    if (!area || chosenView) return
    const observer = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= 1024))
    observer.observe(area)
    return () => observer.disconnect()
  }, [allowed, ticket, chosenView])
  const invalidDates = !!filters.startDate && !!filters.endDate && filters.startDate > filters.endDate
  const options = useAdminApplicationOptions(allowed && ticket === null)
  const { data, error, isLoading, isValidating, mutate } = useAdminApplications(
    { ...filters, companyId }, page, limit, allowed && ticket === null && !invalidCompany && !invalidDates
  )

  const selected = data?.results.find(row => row.applicationId === selectedId)

  useEffect(() => {
    if (selectedId !== null && !selected) setSelectedId(null)
  }, [selectedId, selected])

  useEffect(() => {
    if (search.trim() === filters.search) return
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: search.trim() }))
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [search, filters.search])

  useEffect(() => {
    if (data && page > Math.max(1, data.pages)) setPage(Math.max(1, data.pages))
  }, [data, page])

  function update(key: keyof ApplicationFilters, value: string) {
    setDraft(prev => prev && { ...prev, [key]: value })
  }

  function applyFilters() {
    if (!draft || badRange) return
    const { companyId: nextCompany, ...values } = draft
    setFilters({ ...values, companyId: '', search: search.trim() })
    setPage(1)
    setDraft(null)
    if (nextCompany !== companyId || invalidCompany) {
      const next = new URLSearchParams(params.toString())
      if (nextCompany) next.set('companyId', nextCompany)
      else next.delete('companyId')
      router.replace(next.size ? pathname + '?' + next.toString() : pathname, { scroll: false })
    }
  }

  function reset() {
    setSearch('')
    setFilters({ ...empty, ...monthDates(currentMonth()) })
    setPage(1)
    if (params.has('companyId') || params.has('period')) router.replace(pathname, { scroll: false })
  }

  function changePage(next: number) {
    setPage(next)
    tableTop.current?.scrollIntoView({ block: 'start' })
  }

  if (!allowed) return <p className="p-6 text-muted-foreground">{loading ? 'Loading applications…' : 'Super Admin access required.'}</p>
  if (ticket !== null) {
    return <SuperAdminTicket key={ticket} id={ticket} back={() => {
      if (openedHere.current) router.back()
      else router.replace(companyId && !invalidCompany ? pathname + '?companyId=' + companyId : pathname)
    }} />
  }
  const companies = options.data?.companies ?? []
  const otherSources = (options.data?.sources ?? []).filter(source => source !== 'website')
  const current = companies.find(c => String(c.id) === companyId)
  const draftPeriod = draft ? applicationPeriod(draft.startDate, draft.endDate) : period
  const badRange = !!draft?.startDate && !!draft.endDate && draft.startDate > draft.endDate
  const appliedByName = filters.appliedBy.startsWith('partner:')
    ? companies.find(c => 'partner:' + c.id === filters.appliedBy)?.name
    : options.data?.users.find(u => String(u.id) === filters.appliedBy)?.name
  const activeLabels = [
    ['Applied by', appliedByName || filters.appliedBy], ['Source', filters.source],
    ['Status', filters.loanStatus], ['File', filters.fileStatus], ['Loan', filters.loanType],
    ['Lead', filters.leadType], ['Pickup', filters.pickup],
  ].filter(([, value]) => !!value)
  const activeCount = activeLabels.length + Number(!!companyId || invalidCompany) + Number(period.month !== thisMonth)
  const filtered = activeCount > 0 || !!search
  const monthStart = parseISO(thisMonth + '-01')
  const months = Array.from({ length: 36 }, (_, i) => format(subMonths(monthStart, i), 'yyyy-MM'))
  if (draftPeriod.month && draftPeriod.month !== 'custom' && !months.includes(draftPeriod.month)) months.push(draftPeriod.month)
  const periodLabel = invalidDates ? 'Invalid date range' : period.label
  const total = data && !error && !invalidDates && !invalidCompany ? data.count.toLocaleString('en-IN') : '—'
  const filterSelect = (key: keyof ApplicationFilters, title: string, placeholder: string, values: string[]) => (
    <label className={field}>{title}
      <select className={control + ' capitalize'} value={draft?.[key] ?? ''} onChange={e => update(key, e.target.value)}>
        <option value="">{placeholder}</option>
        {values.map(value => <option key={value} value={value}>{value === 'null' ? 'Not specified' : label(value)}</option>)}
      </select>
    </label>
  )

  return (
    <div ref={tableTop} className="min-w-0 scroll-mt-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight md:text-3xl">
            Applications
            <span aria-live="polite" aria-label={total + ' applications'} className="rounded-lg bg-primary/10 px-2.5 py-1 text-base font-semibold tabular-nums text-primary">{total}</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {invalidCompany ? 'Invalid company' : companyId ? (current?.name || 'Company #' + companyId) : 'All companies'}
            {' · '}{periodLabel}
          </p>
        </div>
        <Button variant="outline" className="h-11 shrink-0 px-3" aria-label="Refresh applications" disabled={isValidating || invalidDates || invalidCompany}
          onClick={() => { void mutate(); void options.mutate() }}>
          <RefreshCw className={'h-4 w-4 ' + (isValidating ? 'animate-spin' : '')} /><span className="ml-2 hidden sm:inline">Refresh</span>
        </Button>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-[1_1_18rem]">
          <span className="sr-only">Search by application or ticket number, name, mobile, email or PAN</span>
          <Search className="pointer-events-none absolute left-3 top-3.5 z-10 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input type="search" className={control + ' bg-card pl-9'} maxLength={120} value={search}
            placeholder="Search name, mobile or ID" onChange={e => setSearch(e.target.value)} />
        </label>
        <div className="flex flex-[1_1_auto] flex-wrap items-center justify-between gap-2 md:grow-0">
          <Dialog open={!!draft} onOpenChange={open => setDraft(open ? { ...filters, companyId } : null)}>
            <DialogTrigger asChild>
              <Button variant="outline" className="h-11 gap-2 px-3" aria-label={'Filters, ' + activeCount + ' active'}>
                <SlidersHorizontal className="h-4 w-4" /> Filters
                {activeCount > 0 && <span className="rounded-full bg-primary px-1.5 text-xs font-semibold leading-5 text-primary-foreground">{activeCount}</span>}
              </Button>
            </DialogTrigger>
            {draft && (
              <DialogContent className="flex max-h-[90dvh] w-[min(42rem,calc(100%-1.25rem))] max-w-2xl flex-col gap-0 overflow-hidden rounded-xl p-0"
                onOpenAutoFocus={event => { event.preventDefault(); closeFilters.current?.focus() }}>
                <DialogHeader className="flex-row items-center border-b border-border px-4 py-2 sm:px-5">
                  <DialogTitle>Filter applications</DialogTitle>
                  <DialogDescription className="sr-only">Choose filters and apply them to both views.</DialogDescription>
                  <DialogClose asChild>
                    <Button ref={closeFilters} variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Close filters"><X className="h-5 w-5" /></Button>
                  </DialogClose>
                </DialogHeader>
                <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-5">
                  <fieldset className="min-w-0">
                    <legend className="mb-2 text-sm font-semibold">Application date</legend>
                    <div className={filterGrid}>
                      <label className={field}>Month
                        <select className={control} value={draftPeriod.month} onChange={e => setDraft({ ...draft, ...monthDates(e.target.value) })}>
                          <option value="">All dates</option>
                          {draftPeriod.month === 'custom' && <option value="custom" disabled>Custom dates</option>}
                          {months.map(month => (
                            <option key={month} value={month}>{format(parseISO(month + '-01'), 'MMMM yyyy')}</option>
                          ))}
                        </select>
                      </label>
                      <label className={field}>From date
                        <Input className={control + ' dark:[color-scheme:dark]'} type="date" value={draft.startDate} max={draft.endDate || undefined} onChange={e => update('startDate', e.target.value)} />
                      </label>
                      <label className={field}>To date
                        <Input className={control + ' dark:[color-scheme:dark]'} type="date" value={draft.endDate} min={draft.startDate || undefined} onChange={e => update('endDate', e.target.value)} />
                      </label>
                    </div>
                    {badRange && <p role="alert" className="mt-2 text-sm text-destructive">From date must be on or before To date.</p>}
                  </fieldset>
                  <fieldset className="min-w-0">
                    <legend className="mb-2 text-sm font-semibold">Source and team</legend>
                    <div className={filterGrid}>
                      <label className={field}>Company / aggregator
                        <select className={control} value={draft.companyId} onChange={e => update('companyId', e.target.value)}>
                          <option value="">All companies</option>
                          {draft.companyId === companyId && companyId && !current && <option value={companyId}>{invalidCompany ? 'Invalid company' : 'Company #' + companyId}</option>}
                          {companies.map(c => <option key={c.id} value={c.id}>{c.name || 'Company #' + c.id}</option>)}
                        </select>
                      </label>
                      <label className={field}>Applied by
                        <select className={control} value={draft.appliedBy} onChange={e => update('appliedBy', e.target.value)}>
                          <option value="">All users</option>
                          {companies.some(c => c.directFreelancer) && (
                            <optgroup label="Freelancers">
                              {companies.filter(c => c.directFreelancer).map(c => (
                                <option key={c.id} value={'partner:' + c.id}>{c.name}</option>
                              ))}
                            </optgroup>
                          )}
                          {options.data?.users.map(u => <option key={u.id} value={u.id}>{u.name || 'User'} (#{u.id})</option>)}
                        </select>
                      </label>
                      <label className={field}>Source
                        <select className={control} value={draft.source} onChange={e => update('source', e.target.value)}>
                          <option value="">All sources</option>
                          <option value="website">Website</option>
                          {otherSources.map(source => (
                            <option key={source} value={source}>{source.toUpperCase().replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </fieldset>
                  <fieldset className="min-w-0">
                    <legend className="mb-2 text-sm font-semibold">Status and loan</legend>
                    <div className={filterGrid}>
                      {filterSelect('loanStatus', 'Application status', 'All statuses', options.data?.loanStatuses ?? [])}
                      {filterSelect('fileStatus', 'File status', 'All files', options.data?.fileStatuses ?? [])}
                      {filterSelect('loanType', 'Loan type', 'All loans', options.data?.loanTypes ?? [])}
                      {filterSelect('leadType', 'Lead type', 'All leads', options.data?.leadTypes ?? [])}
                      {filterSelect('pickup', 'Pickup status', 'All applications', ['picked', 'unpicked'])}
                    </div>
                  </fieldset>
                  {options.error && <p role="alert" className="text-sm text-destructive">Filter options could not load. <button className="underline" onClick={() => void options.mutate()}>Retry</button></p>}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 sm:px-5">
                  <Button variant="ghost" className="h-11 px-2" onClick={() => setDraft({ ...empty, ...monthDates(thisMonth) })}>
                    <RotateCcw className="mr-2 h-4 w-4" />Reset
                  </Button>
                  <Button className="h-11" disabled={badRange} onClick={applyFilters}>Apply filters</Button>
                </div>
              </DialogContent>
            )}
          </Dialog>
          <div className="inline-flex rounded-xl border border-border bg-muted/60 p-0.5" role="group" aria-label="Application view">
            {([['cards', 'Cards', LayoutGrid], ['list', 'List', List]] as const).map(([key, title, Icon]) => (
              <button key={key} aria-pressed={view === key} onClick={() => setView(key)}
                className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm">
                <Icon className="h-4 w-4" aria-hidden />{title}
              </button>
            ))}
          </div>
        </div>
      </div>
      {filtered && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {activeLabels.map(([title, value]) => (
            <span className="max-w-full rounded-md bg-muted px-2 py-1.5 [overflow-wrap:anywhere]" key={title}>
              <span className="text-muted-foreground">{title} </span><span className="font-medium capitalize">{value}</span>
            </span>
          ))}
          <Button size="sm" variant="ghost" className="text-primary" onClick={reset}><RotateCcw className="mr-1.5 h-3.5 w-3.5" />Clear filters</Button>
        </div>
      )}

      <div className="min-w-0">
        {invalidCompany || invalidDates ? (
          <p role="alert" className="py-10 text-center text-sm text-destructive">{invalidCompany ? 'Choose a valid company or clear the filters.' : 'From date must be on or before To date.'}</p>
        ) : error ? (
          <div role="alert" className="space-y-3 py-10 text-center">
            <p>Could not load applications. Check your session and try again.</p>
            <Button variant="outline" onClick={() => void mutate()}>Retry</Button>
          </div>
        ) : isLoading || !data ? (
          <p role="status" className="py-12 text-center text-muted-foreground">Loading applications…</p>
        ) : data.results.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">No applications found{filtered ? ' for these filters' : ''}.</p>
        ) : (
          <>
            {view === 'cards' ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))] gap-3">
                {data.results.map(row => (
                  <ApplicationCard key={row.applicationId} row={row} showDetails={() => setSelectedId(row.applicationId)}
                    ticketLink={row.ticketId ? (
                      <Link href={ticketHref(row.ticketId)} prefetch={false} onClick={() => { openedHere.current = true }}
                        aria-label={'Visit ticket F2FIN-' + row.ticketId}
                        className="inline-flex min-h-11 max-w-full items-center gap-1 px-1 text-xs font-semibold text-primary hover:underline">
                        Visit ticket · F2FIN-{row.ticketId}<ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                      </Link>
                    ) : null}
                  />
                ))}
              </div>
            ) : (
              <Card className="min-w-0 p-3 sm:p-5">
                <AggregatorTableScroll key={JSON.stringify([filters, companyId, page, limit])} label="Applications table">
                  <table className="w-full min-w-[1620px] text-left text-sm">
                    <thead className="bg-muted/60 text-xs text-muted-foreground">
                      <tr>{['Application', 'Application status', 'Source / Applied by', 'Customer', 'Company', 'Amount / Tenure', 'Loan / Lead type', 'Provider', 'Location', 'Pickup status', 'Details'].map(title => (
                        <th key={title} scope="col" className="whitespace-nowrap px-3 py-3.5 font-medium">{title}</th>
                      ))}</tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.results.map(row => (
                        <tr key={row.applicationId} className="hover:bg-muted/40 [&>td]:px-3 [&>td]:py-3.5 [&_small]:mt-1 [&_small]:block [&_small]:text-xs [&_small]:text-muted-foreground">
                          <td className="whitespace-nowrap tabular-nums">
                            <button className="font-semibold text-primary hover:underline" onClick={() => setSelectedId(row.applicationId)}>#{appNo(row)}</button>
                            <small>{date(row)}</small>
                            {row.ticketId && (
                              <Link href={ticketHref(row.ticketId)} prefetch={false} onClick={() => { openedHere.current = true }}
                                className="mt-1 inline-block text-xs font-semibold text-primary hover:underline">
                                Visit ticket · F2FIN-{row.ticketId}
                              </Link>
                            )}
                          </td>
                          <td className="w-44">
                            <StatusBadge value={row.loanStatus} />
                            <small>File · <span className="capitalize">{row.fileStatus || (row.ticketId ? 'Not set' : 'No ticket')}</span></small>
                          </td>
                          <td className="max-w-[160px] break-words">
                            <SourceBadge value={row.source} />
                            {(row.appliedByName || row.appliedBy) && <small>{employee(row)}</small>}
                          </td>
                          <td className="max-w-[230px] break-words font-medium">{row.customerName || '—'}
                            <small>{row.customerContact || '—'}</small><small>{row.customerEmail || '—'}</small>
                          </td>
                          <td className="max-w-[190px] break-words">
                            {row.directFreelancer ? 'Freelancer' : company(row)}
                          </td>
                          <td className="whitespace-nowrap font-medium tabular-nums">{amount(row)}
                            <small>{formatTenure(row.applicationTenure)}</small>
                          </td>
                          <td className="capitalize">{label(row.loanType)}<small>{label(row.leadType)}</small></td>
                          <td className="max-w-[150px] break-words">{row.applicationProvider || '—'}</td>
                          <td className="max-w-[150px] break-words">{location(row)}</td>
                          <td><span className={'rounded-full px-2.5 py-1 text-xs font-medium ' + (row.isPicked ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/10 text-amber-700 dark:text-amber-300')}>
                            {row.isPicked ? 'Picked' : 'Unpicked'}
                          </span></td>
                          <td>
                            {row.ticketId ? (
                              <Button size="sm" variant="outline" asChild>
                                <Link href={ticketHref(row.ticketId)} prefetch={false} onClick={() => { openedHere.current = true }}
                                  aria-label={'Visit ticket F2FIN-' + row.ticketId}>
                                  Visit ticket <ChevronRight className="ml-1 h-3.5 w-3.5" />
                                </Link>
                              </Button>
                            ) : (
                              <Button size="sm" variant="outline" aria-label={'View application ' + appNo(row)} onClick={() => setSelectedId(row.applicationId)}>
                                View application
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </AggregatorTableScroll>
              </Card>
            )}
            {data.pages > 1 && (
              <form key={page + '-' + data.pages} className="mt-4 flex flex-wrap items-center justify-end gap-2 text-sm text-muted-foreground"
                onSubmit={event => {
                  event.preventDefault()
                  const target = Number(new FormData(event.currentTarget).get('page'))
                  if (Number.isInteger(target) && target >= 1 && target <= data.pages) changePage(target)
                }}>
                <label className="flex flex-wrap items-center gap-2">
                  Page
                  <input aria-label="Go to page" type="number" name="page" required min={1} max={data.pages} defaultValue={page}
                    className="h-11 w-20 rounded-md border border-border bg-background px-2 text-foreground focus-visible:ring-2 focus-visible:ring-primary" />
                  of {data.pages.toLocaleString('en-IN')}
                </label>
                <Button variant="outline" className="h-11" type="submit">Go</Button>
              </form>
            )}
            <TablePagination page={page} pageSize={limit} total={data.count} pageSizeOptions={[10, 20, 50, 100]}
              onPageChange={changePage} onPageSizeChange={setLimit} className="mt-4 flex-wrap [&>div]:flex-wrap" />
          </>
        )}
      </div>
      {selected && <ApplicationDetails row={selected} close={() => setSelectedId(null)} />}
    </div>
  )
}
