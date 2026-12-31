'use client'

import { useEffect, useMemo, useState } from 'react'
import confetti from 'canvas-confetti'
import { Sparkles, X, PartyPopper, Clock } from 'lucide-react'
import { useActivePartnerCampaign } from '@/hooks/use-campaigns'
import type { PartnerCampaign } from '@/lib/campaigns-api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

function getTimeParts(diffMs: number) {
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000))
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  }
}

export function PartnerCampaignBanner({ partnerName }: { partnerName?: string }) {
  const { data } = useActivePartnerCampaign(true)
  const campaign = data?.campaign

  const serverOffsetMs = useMemo(() => {
    if (!data?.serverTime) return 0
    const parsed = Date.parse(data.serverTime)
    return Number.isFinite(parsed) ? parsed - Date.now() : 0
  }, [data?.serverTime])

  const [nowMs, setNowMs] = useState<number>(() => Date.now() + serverOffsetMs)
  const [dismissedBanner, setDismissedBanner] = useState(false)
  const [wishModalOpen, setWishModalOpen] = useState(false)

  useEffect(() => {
    setNowMs(Date.now() + serverOffsetMs)
    const timer = setInterval(() => {
      setNowMs(Date.now() + serverOffsetMs)
    }, 1000)
    return () => clearInterval(timer)
  }, [serverOffsetMs])

  const phase = useMemo<'countdown' | 'celebration' | 'expired' | null>(() => {
    if (!campaign) return null
    const fromMs = Date.parse(campaign.visibleFrom)
    const targetMs = Date.parse(campaign.countdownTargetAt)
    const untilMs = Date.parse(campaign.visibleUntil)
    if (!Number.isFinite(fromMs) || !Number.isFinite(targetMs) || !Number.isFinite(untilMs)) {
      return null
    }
    if (nowMs < fromMs || nowMs >= untilMs) return 'expired'
    if (nowMs < targetMs) return 'countdown'
    return 'celebration'
  }, [campaign, nowMs])

  useEffect(() => {
    if (!campaign || phase !== 'celebration' || typeof window === 'undefined') return
    const key = `campaign_wish_seen_${campaign._id}`
    if (localStorage.getItem(key)) return

    localStorage.setItem(key, '1')
    setWishModalOpen(true)
    try {
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } })
    } catch {
      // Ignore confetti errors in headless/restricted environments
    }
  }, [campaign, phase])

  if (!campaign || !phase || phase === 'expired' || dismissedBanner) {
    return null
  }

  const bannerImg = campaign.bannerUrl?.trim() || '/new-year-2027-banner.jpg'

  if (phase === 'countdown') {
    const remaining = getTimeParts(Date.parse(campaign.countdownTargetAt) - nowMs)
    return (
      <div className="relative overflow-hidden rounded-2xl border border-amber-400/30 bg-gradient-to-r from-[#0F172A] via-[#172554] to-[#1E3A8A] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-300/30 px-3 py-0.5 text-xs font-semibold text-amber-300">
              <Clock className="w-3.5 h-3.5" />
              {campaign.subtitle || 'New Year Countdown'}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              {campaign.countdownTitle || 'Counting Down to 2027'}
            </h2>
            <p className="text-sm text-blue-100/85">
              {campaign.countdownSubtitle ||
                'Get ready for a year of bigger milestones, faster closures, and stronger partnerships.'}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {[
              { label: 'Days', value: remaining.days },
              { label: 'Hours', value: remaining.hours },
              { label: 'Mins', value: remaining.minutes },
              { label: 'Secs', value: remaining.seconds },
            ].map((slot) => (
              <div
                key={slot.label}
                className="flex flex-col items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 px-3 py-2 sm:px-4 sm:py-2.5 min-w-[60px] sm:min-w-[70px]"
              >
                <span className="text-xl sm:text-2xl font-extrabold tabular-nums text-amber-300 leading-none">
                  {slot.value}
                </span>
                <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-blue-100/75 mt-1">
                  {slot.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#0F172A] via-[#172554] to-[#1E3A8A] text-white shadow-xl">
        <button
          type="button"
          onClick={() => setDismissedBanner(true)}
          aria-label="Dismiss greeting"
          className="absolute right-3 top-3 z-10 rounded-full bg-black/40 p-1.5 text-white/80 hover:bg-black/60 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid md:grid-cols-[1.15fr_1fr] items-center">
          <div className="w-full overflow-hidden bg-[#0F172A]">
            <img
              src={bannerImg}
              alt={campaign.title}
              className="w-full h-full max-h-56 object-cover object-center"
            />
          </div>

          <div className="p-5 sm:p-6 space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-300/30 px-3 py-0.5 text-xs font-semibold text-amber-300">
              <PartyPopper className="w-3.5 h-3.5" />
              {campaign.subtitle || 'A Year of Possibilities Awaits!'}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              {campaign.title}
            </h2>
            <p className="text-sm text-blue-100/90 leading-relaxed line-clamp-3">
              Dear {partnerName || 'Partner'}, {campaign.introText.split('\n')[0]}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="sm"
                onClick={() => setWishModalOpen(true)}
                className="bg-amber-400 text-slate-950 hover:bg-amber-300 font-semibold"
              >
                <Sparkles className="w-4 h-4 mr-1.5" />
                Read Full Wish
              </Button>
              {campaign.hashtag && (
                <span className="text-xs font-semibold italic text-amber-300">
                  {campaign.hashtag}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <CampaignWishModal
        open={wishModalOpen}
        onOpenChange={setWishModalOpen}
        campaign={campaign}
        partnerName={partnerName}
        bannerImg={bannerImg}
      />
    </>
  )
}

function CampaignWishModal({
  open,
  onOpenChange,
  campaign,
  partnerName,
  bannerImg,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  campaign: PartnerCampaign
  partnerName?: string
  bannerImg: string
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden rounded-2xl">
        <div className="w-full bg-[#0F172A]">
          <img
            src={bannerImg}
            alt={campaign.title}
            className="w-full h-44 sm:h-48 object-cover"
          />
        </div>
        <div className="p-6 space-y-4 max-h-[68vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-primary">
              {campaign.title}
            </DialogTitle>
            <DialogDescription>
              {campaign.subtitle || 'Warm wishes from LendGrid'}
            </DialogDescription>
          </DialogHeader>

          <p className="text-sm font-semibold">Dear {partnerName || 'Partner'},</p>

          <div className="space-y-2.5 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
            {campaign.introText}
          </div>

          {campaign.sectionHeading && (
            <h3 className="text-base font-bold text-primary pt-1">
              {campaign.sectionHeading}
            </h3>
          )}

          {campaign.highlights?.length > 0 && (
            <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2">
              {campaign.highlights.map((item, idx) => (
                <p key={idx} className="text-sm font-medium text-foreground">
                  {item}
                </p>
              ))}
            </div>
          )}

          {campaign.closingText && (
            <p className="text-sm text-muted-foreground">{campaign.closingText}</p>
          )}

          <div className="pt-2 flex items-end justify-between border-t border-border">
            <div className="text-sm">
              <p className="text-muted-foreground">Warm regards,</p>
              <p className="font-bold text-primary">{campaign.signature || 'LendGrid'}</p>
              {campaign.hashtag && (
                <p className="text-xs font-semibold italic text-primary/80">
                  {campaign.hashtag}
                </p>
              )}
            </div>
            <Button onClick={() => onOpenChange(false)}>Continue to Dashboard</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
