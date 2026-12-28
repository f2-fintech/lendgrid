"use client"

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { endOfMonth, format, parseISO, subMonths } from 'date-fns'
import Link from 'next/link'
import { SuperAdminTicket, SourceBadge, StatusBadge, applicationDate, formatTenure } from './SuperAdminTicket'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ChevronRight, FileText, RefreshCw, RotateCcw, Search } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useAdminApplicationOptions, useAdminApplications, type AdminApplication, type ApplicationFilters } from '@/hooks/use-admin-applications'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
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
const field = 'flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground'
const control = 'h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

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
      <DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto bg-background">
        <DialogHeader>
          <DialogTitle>Application #{appNo(row)}</DialogTitle>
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
    setPage(1)
    if (key === 'companyId') {
      router.replace(value ? pathname + '?companyId=' + encodeURIComponent(value) : pathname, { scroll: false })
    } else {
      setFilters(prev => ({ ...prev, [key]: value }))
    }
  }

  function selectMonth(month: string) {
    setPage(1)
    setFilters(prev => ({ ...prev, ...monthDates(month) }))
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
  const filtered = !!companyId || !!search || period.month !== thisMonth ||
    Object.entries(filters).some(([key, value]) => key !== 'startDate' && key !== 'endDate' && !!value)
  const monthStart = parseISO(thisMonth + '-01')
  const months = Array.from({ length: 36 }, (_, i) => format(subMonths(monthStart, i), 'yyyy-MM'))
  if (period.month && period.month !== 'custom' && !months.includes(period.month)) months.push(period.month)
  const periodLabel = invalidDates ? 'Invalid date range' : period.label
  const total = data && !error && !invalidDates && !invalidCompany ? data.count.toLocaleString('en-IN') : '—'
  const filterSelect = (key: keyof ApplicationFilters, title: string, placeholder: string, values: string[]) => (
    <label className={field}>{title}
      <select className={control + ' capitalize'} value={filters[key]} onChange={e => update(key, e.target.value)}>
        <option value="">{placeholder}</option>
        {values.map(value => <option key={value} value={value}>{value === 'null' ? 'Not specified' : label(value)}</option>)}
      </select>
    </label>
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight md:text-3xl">
            Applications
            <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-base font-semibold tabular-nums text-primary">{total}</span>
          </h1>
          <p className="mt-1 break-words text-sm text-muted-foreground">
            {invalidCompany ? 'Invalid company' : companyId ? (current?.name || 'Company #' + companyId) : 'All companies'}
            {' · '}{periodLabel}
          </p>
        </div>
        <Button variant="outline" disabled={isValidating || invalidDates || invalidCompany}
          onClick={() => { void mutate(); void options.mutate() }}>
          <RefreshCw className={'mr-2 h-4 w-4 ' + (isValidating ? 'animate-spin' : '')} /> Refresh
        </Button>
      </div>

      <Card className="space-y-4 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className={field + ' sm:col-span-2'}>Search applications
            <span className="relative">
              <Search className="absolute left-3 top-3 z-10 h-4 w-4" aria-hidden="true" />
              <Input type="search" className={control + ' pl-9'} maxLength={120} value={search}
                placeholder="Application or ticket no., name, mobile, email or PAN" onChange={e => setSearch(e.target.value)} />
            </span>
          </label>
          <label className={field}>Company / aggregator
            <select className={control} value={companyId} onChange={e => update('companyId', e.target.value)}>
              <option value="">All companies</option>
              {companyId && !current && <option value={companyId}>{invalidCompany ? 'Invalid company' : 'Company #' + companyId}</option>}
              {companies.map(c => <option key={c.id} value={c.id}>{c.name || 'Company #' + c.id}</option>)}
            </select>
          </label>
          <label className={field}>Applied by
            <select className={control} value={filters.appliedBy} onChange={e => update('appliedBy', e.target.value)}>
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
            <select className={control} value={filters.source} onChange={e => update('source', e.target.value)}>
              <option value="">All sources</option>
              <option value="website">Website</option>
              {otherSources.map(source => (
                <option key={source} value={source}>{source.toUpperCase().replace(/_/g, ' ')}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 2xl:grid-cols-[1.25fr_repeat(7,minmax(0,1fr))]">
          <label className={field}>Month
            <select className={control} value={period.month} onChange={e => selectMonth(e.target.value)}>
              <option value="">All dates</option>
              {period.month === 'custom' && <option value="custom" disabled>Custom dates</option>}
              {months.map(month => (
                <option key={month} value={month}>{format(parseISO(month + '-01'), 'MMMM yyyy')}</option>
              ))}
            </select>
          </label>
          <label className={field}>From date
            <Input className={control + ' dark:[color-scheme:dark]'} type="date" value={filters.startDate} max={filters.endDate || undefined} onChange={e => update('startDate', e.target.value)} />
          </label>
          <label className={field}>To date
            <Input className={control + ' dark:[color-scheme:dark]'} type="date" value={filters.endDate} min={filters.startDate || undefined} onChange={e => update('endDate', e.target.value)} />
          </label>
          {filterSelect('loanStatus', 'Application status', 'All statuses', options.data?.loanStatuses ?? [])}
          {filterSelect('fileStatus', 'File status', 'All files', options.data?.fileStatuses ?? [])}
          {filterSelect('loanType', 'Loan type', 'All loans', options.data?.loanTypes ?? [])}
          {filterSelect('leadType', 'Lead type', 'All leads', options.data?.leadTypes ?? [])}
          {filterSelect('pickup', 'Pickup status', 'All applications', ['picked', 'unpicked'])}
        </div>
        {options.error && <p role="alert" className="text-sm text-destructive">Filter options could not load. <button className="underline" onClick={() => void options.mutate()}>Retry</button></p>}
      </Card>

      <Card className="scroll-mt-20 p-4 sm:p-5" ref={tableTop}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 aria-live="polite" className="flex flex-wrap items-center gap-2 text-base font-semibold">
            <FileText className="h-5 w-5 text-primary" />
            Total applications
            <span className="text-sm font-medium text-muted-foreground">{periodLabel}</span>
            <span className="tabular-nums">{total}</span>
          </h2>
          <Button size="sm" variant="ghost" className="text-primary" onClick={reset} disabled={!filtered && !invalidCompany}>
            <RotateCcw className="mr-2 h-3.5 w-3.5" />Clear filters
          </Button>
        </div>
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
            {data.pages > 1 && (
              <form key={page + '-' + data.pages} className="mt-4 flex flex-wrap items-center justify-end gap-2 text-sm text-muted-foreground"
                onSubmit={event => {
                  event.preventDefault()
                  const target = Number(new FormData(event.currentTarget).get('page'))
                  if (Number.isInteger(target) && target >= 1 && target <= data.pages) changePage(target)
                }}>
                <label className="flex items-center gap-2">
                  Page
                  <input aria-label="Go to page" type="number" name="page" required min={1} max={data.pages} defaultValue={page}
                    className="h-8 w-20 rounded-md border border-border bg-background px-2 text-foreground focus-visible:ring-2 focus-visible:ring-primary" />
                  of {data.pages.toLocaleString('en-IN')}
                </label>
                <Button variant="outline" size="sm" type="submit">Go</Button>
              </form>
            )}
            <TablePagination page={page} pageSize={limit} total={data.count} pageSizeOptions={[10, 20, 50, 100]}
              onPageChange={changePage} onPageSizeChange={setLimit} className="mt-4" />
          </>
        )}
      </Card>
      {selected && <ApplicationDetails row={selected} close={() => setSelectedId(null)} />}
    </div>
  )
}
