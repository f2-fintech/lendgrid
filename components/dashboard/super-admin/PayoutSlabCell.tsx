"use client"

import { useState } from 'react'
import { ChevronDown, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useUpdateAggregatorProfile } from '@/hooks/use-aggregators'
import type { AggregatorProfile, CommissionRule } from '@/lib/api-types'

type Props = {
  partner: AggregatorProfile
  slabs: CommissionRule[]
  loading: boolean
  editable: boolean
}

export function PayoutSlabCell({ partner, slabs, loading, editable }: Props) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState('')
  const update = useUpdateAggregatorProfile()
  const current = slabs.find(rule => rule.id === partner.commissionRuleId)
  const rate = current?.commissionRate ?? partner.fixedCommissionPercent
  const label = rate == null ? 'Not set' : `${rate}%`

  if (partner.aggregatorType !== 'CHANNEL_PARTNER' && partner.aggregatorType !== 'SOURCER') return <span className="text-muted-foreground">—</span>
  if (!editable) return <span>{label}</span>

  function changeOpen(next: boolean) {
    if (update.isPending) return
    setSelected(current?.id ?? '')
    setOpen(next)
  }

  function save() {
    if (!selected || selected === current?.id || update.isPending) return
    update.mutate({ id: partner._id, commissionRuleId: selected }, {
      onSuccess: () => setOpen(false),
    })
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Edit payout slab for ${partner.companyName}, ${label}`}
          className="inline-flex w-fit items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-500/20 focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-300">
          <span className="tabular-nums">{label}</span>
          {current && <span className="font-medium">{current.ruleName}</span>}
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 space-y-3" aria-label="Edit payout slab">
        <div>
          <h3 className="text-sm font-semibold">Payout Slab</h3>
          <p className="break-words text-xs text-muted-foreground">{partner.companyName}</p>
        </div>
        {loading ? <p className="text-sm">Loading slabs…</p> : slabs.length === 0 ? (
          <p role="alert" className="text-sm">No active slabs available. Refresh and try again.</p>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            {slabs.map(rule => (
              <button key={rule.id} type="button" aria-pressed={selected === rule.id}
                disabled={update.isPending} onClick={() => setSelected(rule.id)}
                className="flex items-center gap-1 rounded-md border border-border px-2 py-2 text-xs hover:bg-muted aria-pressed:border-blue-600 aria-pressed:bg-blue-600 aria-pressed:text-white">
                <span className="font-semibold tabular-nums">{rule.commissionRate}%</span>
                {rule.ruleName}
                {selected === rule.id && <Check className="ml-auto h-3 w-3" />}
              </button>
            ))}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" size="sm" variant="ghost" disabled={update.isPending} onClick={() => changeOpen(false)}>Cancel</Button>
          <Button type="button" size="sm" onClick={save} disabled={!selected || selected === current?.id || update.isPending}>
            {update.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Save
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
