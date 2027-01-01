"use client"

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { CheckCircle, Download, Edit, Eye, LayoutGrid, List, Loader2, Plus, RotateCcw, Search, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import type { AggregatorProfile } from '@/lib/api-types'

type Filters = { status: 'ACTIVE' | 'INACTIVE'; source: string }
type ToolbarProps = {
  filters: Filters
  onApply: (filters: Filters) => void
  sourceLabel: (value: string) => string
  sourcePicker: (source: string, choose: (value: string) => void) => ReactNode
  search: string
  onSearch: (value: string) => void
  cards: boolean
  onViewChange: (cards: boolean) => void
  onAdd: () => void
  canAdd?: boolean
  onExport?: () => void
  isExporting?: boolean
  total: number
  activeCount: number
  inactiveCount: number
}

const defaults: Filters = { status: 'ACTIVE', source: 'ALL' }

export function MobileAggregatorToolbar({
  filters, onApply, sourceLabel, sourcePicker, search, onSearch,
  cards, onViewChange, onAdd, canAdd = true, onExport, isExporting = false, total, activeCount, inactiveCount,
}: ToolbarProps) {
  const [draft, setDraft] = useState<Filters | null>(null)
  const deleted = filters.status === 'INACTIVE'
  const count = Number(deleted) + Number(filters.source !== 'ALL')

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight">
            Aggregators
            <span aria-live="polite" className="rounded-lg bg-primary/10 px-2.5 py-1 text-base font-semibold tabular-nums text-primary">{total}</span>
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {activeCount + inactiveCount} total · {activeCount} active · {inactiveCount} deleted
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onExport && (
            <Button variant="outline" className="h-11 gap-1.5 px-3" disabled={isExporting} onClick={onExport} aria-label="Export aggregators to Excel">
              {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {isExporting ? 'Exporting' : 'Export'}
            </Button>
          )}
          {!deleted && canAdd && (
            <Button className="h-11 shrink-0 gap-1.5 px-3" aria-label="Add new aggregator" onClick={onAdd}>
              <Plus className="h-4 w-4" />Add
            </Button>
          )}
        </div>
      </div>
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-3.5 z-10 h-4 w-4 text-muted-foreground" aria-hidden />
        <Input type="search" aria-label="Search aggregators" placeholder="Search aggregators" value={search}
          onChange={event => onSearch(event.target.value)} className="h-11 min-w-0 rounded-lg border-border bg-card pl-9 text-base" />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Dialog open={!!draft} onOpenChange={open => setDraft(open ? filters : null)}>
          <DialogTrigger asChild>
            <Button variant="outline" className="h-11 gap-2 px-3" aria-label={'Filters, ' + count + ' active'}>
              <SlidersHorizontal className="h-4 w-4" />Filters
              {count > 0 && <span className="rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground">{count}</span>}
            </Button>
          </DialogTrigger>
          {draft && (
            <DialogContent className="flex max-h-[90dvh] w-[min(30rem,calc(100%-1.25rem))] flex-col gap-0 overflow-hidden rounded-xl p-0">
              <DialogHeader className="flex-row items-center border-b border-border px-4 py-2">
                <DialogTitle>Filter aggregators</DialogTitle>
                <DialogDescription className="sr-only">Choose an account status and referral source.</DialogDescription>
                <DialogClose asChild>
                  <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Close filters"><X className="h-5 w-5" /></Button>
                </DialogClose>
              </DialogHeader>
              <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4">
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Account status</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(['ACTIVE', 'INACTIVE'] as const).map(status => (
                      <Button key={status} variant="outline" aria-pressed={draft.status === status}
                        className="h-11 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
                        onClick={() => setDraft({ ...draft, status })}>
                        {status === 'ACTIVE' ? 'Active' : 'Deleted'}
                      </Button>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1 text-sm">
                    <span className="font-semibold">Sourced by</span>
                    <span className="text-primary [overflow-wrap:anywhere]">{sourceLabel(draft.source)}</span>
                  </div>
                  <div className="overflow-hidden rounded-lg border border-border [&_[cmdk-item]]:min-h-11 [&_input]:h-11 [&_input]:text-base">
                    {sourcePicker(draft.source, source => setDraft({ ...draft, source }))}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t border-border px-4 py-3">
                <Button variant="ghost" className="h-11 gap-2 px-2" onClick={() => setDraft(defaults)}><RotateCcw className="h-4 w-4" />Reset</Button>
                <Button className="h-11" onClick={() => { onApply(draft); setDraft(null) }}>Apply filters</Button>
              </div>
            </DialogContent>
          )}
        </Dialog>
        <div className="inline-flex rounded-xl border border-border bg-muted/60 p-0.5" role="group" aria-label="Aggregator view">
          {([['Cards', LayoutGrid], ['List', List]] as const).map(([title, Icon]) => (
            <button key={title} aria-pressed={cards === (title === 'Cards')} onClick={() => onViewChange(title === 'Cards')}
              className="flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm">
              <Icon className="h-4 w-4" aria-hidden />{title}
            </button>
          ))}
        </div>
      </div>
      {count > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {deleted && <span className="rounded-md bg-muted px-2 py-1.5">Deleted</span>}
          {filters.source !== 'ALL' && <span className="max-w-full rounded-md bg-muted px-2 py-1.5 [overflow-wrap:anywhere]">{sourceLabel(filters.source)}</span>}
          <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => onApply(defaults)}><RotateCcw className="h-3.5 w-3.5" />Clear filters</Button>
        </div>
      )}
    </div>
  )
}

type CardProps = {
  partner: AggregatorProfile
  applications: ReactNode
  payout: ReactNode
  commission: string
  joined: string
  onReferral: () => void
  onView: () => void
  onEnableOms: () => void
  onDelete: () => void
  onRestore: () => void
  canDelete?: boolean
  canEditProfiles?: boolean
}

export function MobileAggregatorCard({
  partner, applications, payout, commission, joined, onReferral, onView, onEnableOms, onDelete, onRestore, canDelete = true, canEditProfiles = true,
}: CardProps) {
  const inactive = partner.user?.status === 'INACTIVE'
  const profile = '/super-admin/aggregators/profile/' + partner._id
  const source = partner.sourcingType === 'OMS' || partner.omsReferredBy || partner.omsReferral
    ? partner.omsReferral?.employeeName || partner.omsReferredBy || 'OMS Staff'
    : partner.referredByAggregator?.companyName || partner.referredByReferralCode ||
      (partner.sourcingType === 'AGGREGATOR' || partner.referredByAggregatorId ? 'Partner' : partner.sourcingType === 'DIRECT' ? 'Direct' : 'Assign')
  const kyc = (partner.kycStatus || 'PENDING').toUpperCase()
  const tone = kyc === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : kyc === 'REJECTED' ? 'bg-red-500/10 text-red-700 dark:text-red-300'
    : 'bg-amber-500/10 text-amber-800 dark:text-amber-300'

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-border bg-card text-sm shadow-sm [overflow-wrap:anywhere]">
      <div className="space-y-1 px-4 pt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs">
          <span className="font-medium text-muted-foreground">
            {partner.aggregatorType === 'CHANNEL_PARTNER' ? 'Channel Partner' : partner.aggregatorType === 'SOURCER' ? 'Sourcer' : 'Not set'}
            {partner.companyId && ' · #' + partner.companyId}
          </span>
          <span className={inactive ? 'text-red-600 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'}>{partner.user?.status}</span>
        </div>
        <h2 className="text-base font-semibold leading-snug">{partner.companyName}</h2>
        <p className="text-xs text-muted-foreground">{partner.user?.email}</p>
      </div>
      <dl className="m-3 grid flex-1 grid-cols-2 items-start gap-x-2 gap-y-3 rounded-lg bg-muted/50 p-3 text-xs [&_dt]:mb-1 [&_dt]:text-muted-foreground">
        <div><dt>Applications</dt><dd className="[&_a]:min-h-8">{applications}</dd></div>
        <div><dt>Commission</dt><dd className="flex min-h-8 items-center text-sm font-semibold tabular-nums">{commission}</dd></div>
        <div><dt>Payout slab</dt><dd className="[&_button]:min-h-10 [&_button]:max-w-full [&_button]:flex-wrap [&_button]:px-1.5">{payout}</dd></div>
        <div>
          <dt>KYC status</dt>
          <dd>
            <Link href={profile + '?tab=banking#kyc-verification'} aria-label={'Review KYC for ' + partner.companyName + ': ' + kyc}
              className="inline-flex min-h-10 max-w-full items-center hover:underline">
              <span className={'rounded-full px-2 py-1 text-[11px] font-semibold ' + tone}>{kyc.replace(/_/g, ' ')}</span>
            </Link>
          </dd>
        </div>
        <div className="col-span-2 flex flex-wrap items-center justify-between gap-x-2 border-t border-border pt-1">
          <dt>Sourced by</dt>
          <dd className="min-w-0">
            {canEditProfiles ? (
              <button onClick={onReferral} aria-label={'Change referral source for ' + partner.companyName}
                className="inline-flex min-h-10 max-w-full items-center gap-1.5 text-left font-medium text-primary">
                {source}<Edit className="h-3.5 w-3.5 shrink-0" />
              </button>
            ) : (
              <span className="inline-flex min-h-10 max-w-full items-center font-medium text-foreground">{source}</span>
            )}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-x-2 px-4 pb-3 text-xs text-muted-foreground">
        <span>Joined {joined}</span>
        {partner.isOmsEnabled ? (
          <span className="inline-flex items-center gap-1"><CheckCircle className="h-3.5 w-3.5 text-emerald-500" />OMS enabled</span>
        ) : canEditProfiles ? <button className="min-h-10 font-medium text-primary" onClick={onEnableOms}>Enable OMS</button> : <span>OMS disabled</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-2 py-1">
        {inactive ? (
          canEditProfiles ? (
            <Button variant="ghost" className="h-11 gap-2 text-primary" onClick={onRestore}><RotateCcw className="h-4 w-4" />Restore</Button>
          ) : (
            <span className="px-2 py-2 text-xs text-muted-foreground">Inactive account</span>
          )
        ) : (
          <>
            <Button variant="ghost" className="h-11 gap-1.5 px-2 text-primary" onClick={onView}><Eye className="h-4 w-4" />View</Button>
            <Button asChild variant="ghost" className="h-11 gap-1.5 px-2">
              <Link href={canEditProfiles ? profile : profile + '?tab=banking#kyc-verification'}>
                <Edit className="h-4 w-4" />{canEditProfiles ? 'Edit' : 'Review KYC'}
              </Link>
            </Button>
            {canDelete && (
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="ml-auto h-11 w-11 p-0 text-red-600 dark:text-red-300" aria-label={'Delete ' + partner.companyName}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="w-[min(24rem,calc(100%-2rem))] rounded-xl p-5">
                  <DialogHeader>
                    <DialogTitle>Delete aggregator?</DialogTitle>
                    <DialogDescription className="max-w-full [overflow-wrap:anywhere]">
                      {partner.companyName} will move to Deleted Aggregators.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex justify-end gap-2">
                    <DialogClose asChild><Button variant="outline" className="h-11">Cancel</Button></DialogClose>
                    <DialogClose asChild><Button variant="destructive" className="h-11" onClick={onDelete}>Delete</Button></DialogClose>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </>
        )}
      </div>
    </article>
  )
}
