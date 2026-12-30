"use client"

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Cake,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  MessageCircle,
  Phone,
  Search,
  Send,
  Sparkles,
} from 'lucide-react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CardSkeleton } from '@/components/ui/loading-skeleton'

import { useAuth } from '@/lib/auth'
import { useCustomerBirthdays, useMarkBirthdayWished } from '@/hooks/use-birthdays'
import { CustomerBirthdayItem } from '@/lib/api-types'
import { capitalizeEachWord } from '@/lib/utils'

type WishTone = 'warm' | 'formal' | 'belated'

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTH_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/* ------------------------------ helpers ------------------------------ */

function getIstToday() {
  const istNow = new Date(Date.now() + 330 * 60 * 1000)
  return { year: istNow.getUTCFullYear(), month: istNow.getUTCMonth(), day: istNow.getUTCDate() }
}

const dateKey = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

function cleanName(name?: string): string {
  return capitalizeEachWord((name || '').replace(/\s+/g, ' ').trim()) || 'Valued Client'
}

function getInitials(name?: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'CL'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function getOccurrenceDateKey(item: CustomerBirthdayItem): string | null {
  const match = item.dob?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match || !item.wishYear) return null
  const month = Number(match[2])
  let day = Number(match[3])
  const isLeap = (item.wishYear % 4 === 0 && item.wishYear % 100 !== 0) || item.wishYear % 400 === 0
  if (month === 2 && day === 29 && !isLeap) day = 28
  return `${item.wishYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function formatDayMonth(dob: string): string {
  const match = dob?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return dob || 'N/A'
  return `${Number(match[3])} ${MONTH_SHORT[Number(match[2]) - 1] || ''}`
}

function formatDobFull(dob: string): string {
  const match = dob?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return dob || 'N/A'
  return `${Number(match[3])} ${MONTH_SHORT[Number(match[2]) - 1] || ''} ${match[1]}`
}

function formatKeyLong(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  return `${d} ${MONTH_FULL[m - 1]} ${y}`
}

function statusDot(item: CustomerBirthdayItem): string {
  if (item.isWished) return 'bg-green-400'
  if (item.bucket === 'TODAY' || item.daysUntilBirthday === 0) return 'bg-cyan-400'
  if (item.bucket === 'MISSED' || item.daysUntilBirthday < 0) return 'bg-yellow-400'
  return 'bg-primary'
}

function getBucketBadge(item: CustomerBirthdayItem): { label: string; className: string } {
  if (item.isWished) return { label: 'Wished', className: 'bg-green-500/20 text-green-400 border-green-500/30' }
  if (item.bucket === 'TODAY' || item.daysUntilBirthday === 0) {
    return { label: 'Today', className: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' }
  }
  if (item.bucket === 'UPCOMING' || item.daysUntilBirthday > 0) {
    const n = item.daysUntilBirthday
    return { label: `In ${n} ${n === 1 ? 'day' : 'days'}`, className: 'bg-primary/20 text-primary border-primary/30' }
  }
  if (item.bucket === 'MISSED' || item.daysUntilBirthday < 0) {
    const n = Math.abs(item.daysUntilBirthday)
    return { label: `Missed · ${n} ${n === 1 ? 'day' : 'days'} ago`, className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' }
  }
  return { label: 'This month', className: 'bg-muted text-muted-foreground border-border' }
}

function buildDefaultWishMessage(customer: CustomerBirthdayItem, tone: WishTone): string {
  const name = cleanName(customer.name)
  if (tone === 'belated') {
    return `Belated Happy Birthday, ${name}! Wishing you continued success, good health, and prosperity ahead. Warm regards from F2 Fintech / LendGrid.`
  }
  if (tone === 'formal') {
    return `Dear ${name}, wishing you a very Happy Birthday! May this year bring you great health, happiness, and financial success. Warm regards, F2 Fintech.`
  }
  if (customer.bucket === 'UPCOMING') {
    return `Happy Birthday in advance, ${name}! Wishing you a wonderful year ahead filled with success and happiness. Warm regards from F2 Fintech / LendGrid.`
  }
  return `Happy Birthday, ${name}! Wishing you a joyful year ahead filled with health, happiness, and success. Warm regards from F2 Fintech / LendGrid.`
}

/* --------------------------- small components --------------------------- */

function Avatar({ name, size = 'md' }: { name?: string; size?: 'md' | 'lg' }) {
  const cls =
    size === 'lg'
      ? 'w-20 h-20 text-2xl ring-4 ring-primary/20'
      : 'w-9 h-9 text-xs'
  return (
    <div
      className={`${cls} rounded-full bg-primary/15 border border-primary/30 text-primary font-semibold flex items-center justify-center shrink-0`}
    >
      {getInitials(name)}
    </div>
  )
}

function BirthdayRow({
  item,
  onWish,
  cta,
  showStatusBadge = false,
}: {
  item: CustomerBirthdayItem
  onWish: (c: CustomerBirthdayItem) => void
  cta: string
  showStatusBadge?: boolean
}) {
  const badge = getBucketBadge(item)
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/50 p-2.5 hover:border-primary/40 transition-colors">
      <Avatar name={item.name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{cleanName(item.name)}</p>
          {showStatusBadge && (
            <Badge className={`border text-[10px] px-1.5 py-0 shrink-0 ${badge.className}`}>
              {badge.label}
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate">
          {formatDayMonth(item.dob)} · Turning {item.ageTurning}
        </p>
      </div>
      {item.normalizedPhone ? (
        <Button
          type="button"
          size="sm"
          variant={item.isWished ? 'outline' : 'default'}
          onClick={() => onWish(item)}
          className={
            item.isWished
              ? 'h-8 px-3 text-xs border-border text-foreground hover:bg-muted shrink-0'
              : 'h-8 px-3 text-xs bg-primary text-primary-foreground hover:bg-primary/90 shrink-0'
          }
        >
          <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
          {cta}
        </Button>
      ) : (
        <Badge variant="outline" className={`text-[11px] shrink-0 ${badge.className}`}>
          No valid number
        </Badge>
      )}
    </div>
  )
}

function ListCard({
  title,
  description,
  icon: Icon,
  iconClass,
  count,
  emptyText,
  children,
}: {
  title: string
  description: string
  icon: React.ElementType
  iconClass: string
  count: number
  emptyText: string
  children: React.ReactNode
}) {
  return (
    <Card className="bg-card border-border flex flex-col h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconClass}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base text-foreground">{title}</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">{description}</CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="border-border text-muted-foreground shrink-0">
            {count}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0 flex-1">
        {count === 0 ? (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-muted-foreground">
            <Cake className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">{emptyText}</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">{children}</div>
        )}
      </CardContent>
    </Card>
  )
}

/* ------------------------------- main view ------------------------------- */

export function CustomerBirthdays() {
  const { loading: authLoading, user, role } = useAuth('lendgrid_sales')
  const employeeId = !authLoading && role === 'lendgrid_sales' && user?.source === 'oms'
    ? String(user.omsUserId ?? '') : ''
  const today = useMemo(() => getIstToday(), [])
  const todayKey = dateKey(today.year, today.month, today.day)

  const [calendarYear, setCalendarYear] = useState(today.year)
  const [calendarMonth, setCalendarMonth] = useState(today.month)
  const { data, isLoading, isError, error, refetch } = useCustomerBirthdays(
    employeeId,
    calendarMonth + 1,
    calendarYear
  )
  const markWishedMutation = useMarkBirthdayWished(employeeId)
  const [selectedKey, setSelectedKey] = useState(todayKey)
  const [searchTerm, setSearchTerm] = useState('')
  const [spotIndex, setSpotIndex] = useState(0)

  const [selectedCustomer, setSelectedCustomer] = useState<CustomerBirthdayItem | null>(null)
  const [selectedTone, setSelectedTone] = useState<WishTone>('warm')
  const [wishMessage, setWishMessage] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const items = useMemo(() => data?.data ?? [], [data?.data])

  const searched = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return items
    return items.filter(
      (i) =>
        i.name?.toLowerCase().includes(term) ||
        i.contact?.toLowerCase().includes(term) ||
        i.email?.toLowerCase().includes(term)
    )
  }, [items, searchTerm])

  const selectedMonthPrefix = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-`

  // Scope top cards to the currently selected calendar month
  const monthItems = useMemo(
    () =>
      searched.filter((i) => {
        const key = getOccurrenceDateKey(i)
        return key ? key.startsWith(selectedMonthPrefix) : false
      }),
    [searched, selectedMonthPrefix]
  )

  // Today's birthdays (pending first, wished last)
  const todayAll = useMemo(
    () =>
      monthItems
        .filter((i) => i.bucket === 'TODAY' || i.daysUntilBirthday === 0)
        .sort((a, b) => Number(a.isWished) - Number(b.isWished)),
    [monthItems]
  )
  const upcoming = useMemo(
    () =>
      monthItems
        .filter((i) => i.daysUntilBirthday > 0 && !i.isWished)
        .sort((a, b) => a.daysUntilBirthday - b.daysUntilBirthday),
    [monthItems]
  )
  const missed = useMemo(
    () =>
      monthItems
        .filter((i) => i.daysUntilBirthday < 0 && !i.isWished)
        .sort((a, b) => b.daysUntilBirthday - a.daysUntilBirthday),
    [monthItems]
  )

  // Spotlight: today's birthdays (even if wished), otherwise next upcoming / future birthday in selected month (never missed)
  const spotlightList =
    todayAll.length > 0
      ? todayAll
      : upcoming.slice(0, 1)
  const spotlight = spotlightList[Math.min(spotIndex, Math.max(spotlightList.length - 1, 0))]
  const spotlightIsToday = todayAll.length > 0

  const itemsByKey = useMemo(() => {
    const map = new Map<string, CustomerBirthdayItem[]>()
    for (const item of searched) {
      const key = getOccurrenceDateKey(item)
      if (!key) continue
      const list = map.get(key)
      if (list) list.push(item)
      else map.set(key, [item])
    }
    return map
  }, [searched])

  const calendarMeta = useMemo(() => {
    const first = new Date(Date.UTC(calendarYear, calendarMonth, 1))
    const leadingBlanks = (first.getUTCDay() + 6) % 7
    const daysInMonth = new Date(Date.UTC(calendarYear, calendarMonth + 1, 0)).getUTCDate()
    const prefix = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-`
    let monthCount = 0
    itemsByKey.forEach((list, key) => {
      if (key.startsWith(prefix)) monthCount += list.length
    })
    return { leadingBlanks, daysInMonth, monthCount, label: `${MONTH_FULL[calendarMonth]} ${calendarYear}` }
  }, [calendarYear, calendarMonth, itemsByKey])

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(calendarYear, calendarMonth + delta, 1))
    const nextYear = next.getUTCFullYear()
    const nextMonth = next.getUTCMonth()
    setCalendarYear(nextYear)
    setCalendarMonth(nextMonth)
    setSpotIndex(0)
    setSelectedKey(
      nextYear === today.year && nextMonth === today.month
        ? todayKey
        : dateKey(nextYear, nextMonth, 1)
    )
  }

  const jumpToToday = () => {
    setCalendarYear(today.year)
    setCalendarMonth(today.month)
    setSelectedKey(todayKey)
  }

  const selectedDayItems = itemsByKey.get(selectedKey) ?? []

  const openWishDialog = (customer: CustomerBirthdayItem) => {
    const tone: WishTone = customer.bucket === 'MISSED' ? 'belated' : 'warm'
    setSelectedCustomer(customer)
    setSelectedTone(tone)
    setWishMessage(customer.lastWishedMessage || buildDefaultWishMessage(customer, tone))
    setIsDialogOpen(true)
  }

  const handleSendWhatsApp = async () => {
    if (!selectedCustomer?.normalizedPhone || !wishMessage.trim()) return
    const waUrl = `https://wa.me/${selectedCustomer.normalizedPhone}?text=${encodeURIComponent(wishMessage.trim())}`
    window.open(waUrl, '_blank', 'noopener,noreferrer')

    await markWishedMutation.mutateAsync({
      customerId: selectedCustomer.customerId,
      wishYear: selectedCustomer.wishYear,
      customerName: selectedCustomer.name,
      customerContact: selectedCustomer.contact,
      companyId: selectedCustomer.companyId,
      message: wishMessage.trim(),
    })
    setIsDialogOpen(false)
    setSelectedCustomer(null)
  }

  if (!authLoading && !employeeId) return null
  const loading = authLoading || isLoading

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2.5">
            <Cake className="w-7 h-7 text-primary" />
            Customer Birthdays
          </h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">
            Send personalized WhatsApp birthday wishes to clients whose applications you filed
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search by name or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-10 pl-9 bg-card border-border text-foreground"
          />
        </div>
      </div>

      {isError ? (
        <Alert className="bg-red-500/10 border-red-500/30">
          <AlertCircle className="h-4 w-4 text-red-400" />
          <AlertDescription className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-red-400">
            <span>{error instanceof Error ? error.message : 'Failed to load customer birthdays.'}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="border-red-500/30 text-red-400 hover:bg-red-500/20 w-fit"
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : loading ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <CardSkeleton headerLines={2} bodyHeight={260} />
          <CardSkeleton headerLines={1} bodyHeight={260} />
          <CardSkeleton headerLines={1} bodyHeight={260} />
        </div>
      ) : (
        <>
          {/* Row 1: spotlight + upcoming + missed */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            {/* Spotlight */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <Card className="relative overflow-hidden border-primary/30 bg-gradient-to-br from-primary/25 via-primary/10 to-card h-full flex flex-col">
                <Cake className="absolute -right-6 -bottom-6 w-40 h-40 text-primary/10 pointer-events-none" />
                <CardContent className="p-6 flex-1 flex flex-col items-center text-center relative">
                  <div className="text-center">
                    <p className="text-sm font-semibold text-foreground">
                      {spotlight
                        ? spotlightIsToday
                          ? spotlight.isWished
                            ? 'Birthday today · Wished'
                            : 'Birthday today'
                          : `Next birthday · ${formatDayMonth(spotlight.dob)}`
                        : 'Next birthday'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {calendarMeta.label}
                    </p>
                  </div>

                  {spotlight ? (
                    <>
                      <div className="mt-5">
                        <Avatar name={spotlight.name} size="lg" />
                      </div>
                      <h2 className="mt-3 text-xl font-bold text-foreground">{cleanName(spotlight.name)}</h2>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        Turning {spotlight.ageTurning} · {spotlight.applicationCount}{' '}
                        {spotlight.applicationCount === 1 ? 'application' : 'applications'}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <Badge className={`border text-xs ${getBucketBadge(spotlight).className}`}>
                          {getBucketBadge(spotlight).label}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Phone className="w-3 h-3" />
                          {spotlight.contact || 'No phone'}
                        </span>
                      </div>

                      {spotlight.normalizedPhone ? (
                        <Button
                          type="button"
                          variant={spotlight.isWished ? 'outline' : 'default'}
                          onClick={() => openWishDialog(spotlight)}
                          className={
                            spotlight.isWished
                              ? 'mt-5 rounded-lg px-5 border-border text-foreground hover:bg-muted'
                              : 'mt-5 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg px-5'
                          }
                        >
                          <MessageCircle className="w-4 h-4 mr-2" />
                          {spotlight.isWished ? 'Wish again' : 'Wish on WhatsApp'}
                        </Button>
                      ) : (
                        <Badge variant="outline" className="mt-5 border-border text-muted-foreground">
                          No valid number
                        </Badge>
                      )}

                      {spotlightList.length > 1 && (
                        <div className="mt-4 flex items-center gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            aria-label="Previous"
                            onClick={() => setSpotIndex((i) => (i - 1 + spotlightList.length) % spotlightList.length)}
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </Button>
                          <span className="text-xs text-muted-foreground">
                            {Math.min(spotIndex, spotlightList.length - 1) + 1} of {spotlightList.length}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            aria-label="Next"
                            onClick={() => setSpotIndex((i) => (i + 1) % spotlightList.length)}
                          >
                            <ChevronRight className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-muted-foreground min-h-[170px]">
                      <Cake className="w-8 h-8 mb-2 opacity-50" />
                      <p className="text-sm max-w-[230px]">
                        Nothing pending right now. New birthdays will appear here as they approach.
                      </p>
                    </div>
                  )}

                </CardContent>
              </Card>
            </motion.div>

            {/* Upcoming */}
            <ListCard
              title="Upcoming birthdays"
              description={calendarMeta.label}
              icon={CalendarDays}
              iconClass="bg-primary/15 text-primary"
              count={upcoming.length}
              emptyText={`No upcoming birthdays in ${calendarMeta.label}`}
            >
              {upcoming.map((c) => (
                <BirthdayRow key={`${c.customerId}-${c.wishYear}`} item={c} onWish={openWishDialog} cta="Wish" />
              ))}
            </ListCard>

            {/* Missed */}
            <ListCard
              title="Missed birthdays"
              description={calendarMeta.label}
              icon={Clock}
              iconClass="bg-yellow-500/15 text-yellow-400"
              count={missed.length}
              emptyText={`Nothing missed in ${calendarMeta.label}`}
            >
              {missed.map((c) => (
                <BirthdayRow
                  key={`${c.customerId}-${c.wishYear}`}
                  item={c}
                  onWish={openWishDialog}
                  cta="Belated wish"
                />
              ))}
            </ListCard>
          </div>

          {/* Row 2: compact calendar + selected day */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <Card className="bg-card border-border xl:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CardTitle className="text-base text-foreground">Birthday calendar</CardTitle>
                    <Badge variant="outline" className="border-border text-muted-foreground text-xs font-normal">
                      {calendarMeta.monthCount} {calendarMeta.monthCount === 1 ? 'birthday' : 'birthdays'}
                    </Badge>
                  </div>
                  <div className="flex items-center rounded-lg border border-border bg-background p-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => shiftMonth(-1)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      aria-label="Previous month"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={jumpToToday}
                      className="h-8 px-3 text-xs font-medium text-foreground hover:bg-muted min-w-[130px]"
                    >
                      {calendarMeta.label}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => shiftMonth(1)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      aria-label="Next month"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <div className="min-w-[520px]">
                    <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                      {WEEKDAYS.map((d) => (
                        <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">
                          {d}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {Array.from({ length: calendarMeta.leadingBlanks }).map((_, i) => (
                        <div key={`b-${i}`} className="h-[58px] rounded-lg bg-muted/5" />
                      ))}
                      {Array.from({ length: calendarMeta.daysInMonth }).map((_, idx) => {
                        const day = idx + 1
                        const key = dateKey(calendarYear, calendarMonth, day)
                        const list = itemsByKey.get(key) ?? []
                        const isToday = key === todayKey
                        const isSelected = key === selectedKey
                        const cls = isSelected
                          ? 'border-primary/70 bg-primary/10 ring-1 ring-primary/30'
                          : isToday
                            ? 'border-cyan-500/50 bg-cyan-500/[0.06]'
                            : list.length > 0
                              ? 'border-border bg-background/70 hover:border-primary/40'
                              : 'border-border/40 bg-background/30 hover:border-border'
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setSelectedKey(key)}
                            className={`h-[58px] rounded-lg border p-1.5 flex flex-col justify-between text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${cls}`}
                          >
                            <span
                              className={`text-xs font-semibold ${isToday ? 'text-cyan-400' : 'text-foreground/90'}`}
                            >
                              {day}
                            </span>
                            {list.length > 0 && (
                              <span className="flex items-center gap-1">
                                {list.slice(0, 3).map((c) => (
                                  <span
                                    key={`${c.customerId}-${c.wishYear}`}
                                    className={`w-2 h-2 rounded-full ${statusDot(c)}`}
                                  />
                                ))}
                                {list.length > 3 && (
                                  <span className="text-[10px] text-muted-foreground">+{list.length - 3}</span>
                                )}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-400" />Today</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-primary" />Upcoming</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-400" />Missed</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-400" />Wished</span>
                </div>
              </CardContent>
            </Card>

            {/* Selected day */}
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base text-foreground">{formatKeyLong(selectedKey)}</CardTitle>
                    <CardDescription className="text-xs text-muted-foreground">
                      {selectedDayItems.length}{' '}
                      {selectedDayItems.length === 1 ? 'client birthday' : 'client birthdays'}
                    </CardDescription>
                  </div>
                  {selectedKey === todayKey && (
                    <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30">Today</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                {selectedDayItems.length === 0 ? (
                  <div className="min-h-[200px] flex flex-col items-center justify-center text-center text-muted-foreground">
                    <CalendarDays className="w-8 h-8 mb-2 opacity-50" />
                    <p className="text-sm">No birthdays on this day.</p>
                    <p className="text-xs mt-1">Pick a day with a coloured dot.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                    {selectedDayItems.map((c) => (
                      <BirthdayRow
                        key={`${c.customerId}-${c.wishYear}`}
                        item={c}
                        onWish={openWishDialog}
                        showStatusBadge
                        cta={
                          c.isWished
                            ? 'Wish again'
                            : c.bucket === 'MISSED' || c.daysUntilBirthday < 0
                              ? 'Belated wish'
                              : 'Wish'
                        }
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Wish modal */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="bg-background border-border text-foreground max-w-lg p-6">
          <DialogHeader className="text-left space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-foreground">Send birthday wish</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Edit the message, then open WhatsApp to send it
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedCustomer && (
            <div className="space-y-4 pt-2">
              <div className="rounded-xl bg-card border border-border p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={selectedCustomer.name} />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-foreground truncate">
                      {cleanName(selectedCustomer.name)}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-primary/80" />+{selectedCustomer.normalizedPhone}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Cake className="w-3 h-3 text-primary/80" />
                        {formatDobFull(selectedCustomer.dob)} · Turning {selectedCustomer.ageTurning}
                      </span>
                    </div>
                  </div>
                </div>
                <Badge className={`border text-xs shrink-0 ${getBucketBadge(selectedCustomer).className}`}>
                  {getBucketBadge(selectedCustomer).label}
                </Badge>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="wish-message" className="text-sm font-medium text-foreground">
                    Message
                  </Label>
                  <div className="inline-flex items-center rounded-lg border border-border bg-card p-0.5">
                    {(['warm', 'formal', 'belated'] as const).map((tone) => {
                      const active = selectedTone === tone
                      return (
                        <Button
                          key={tone}
                          type="button"
                          variant={active ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => {
                            setSelectedTone(tone)
                            setWishMessage(buildDefaultWishMessage(selectedCustomer, tone))
                          }}
                          className={
                            active
                              ? 'h-6 px-2.5 text-xs capitalize bg-primary text-primary-foreground'
                              : 'h-6 px-2.5 text-xs capitalize text-muted-foreground hover:text-foreground'
                          }
                        >
                          {tone}
                        </Button>
                      )
                    })}
                  </div>
                </div>

                <Textarea
                  id="wish-message"
                  value={wishMessage}
                  onChange={(e) => setWishMessage(e.target.value)}
                  rows={4}
                  className="bg-card border-border text-foreground resize-none rounded-xl text-sm leading-relaxed focus-visible:ring-primary/40"
                  placeholder="Write your personalized birthday wish..."
                />

                {/* Chat-bubble preview */}
                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                  <p className="text-[11px] text-muted-foreground mb-2">Preview as the client will see it</p>
                  <div className="flex justify-end">
                    <div className="max-w-[88%] rounded-2xl rounded-tr-sm bg-primary/15 border border-primary/25 px-3 py-2">
                      <p className="text-sm text-foreground whitespace-pre-wrap break-words">
                        {wishMessage.trim() || '…'}
                      </p>
                      <p className="text-[10px] text-muted-foreground text-right mt-1">
                        {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground text-right">{wishMessage.length} characters</p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  className="border-border text-foreground hover:bg-muted rounded-lg"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleSendWhatsApp}
                  disabled={!wishMessage.trim() || markWishedMutation.isPending}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg"
                >
                  {markWishedMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Send via WhatsApp
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
