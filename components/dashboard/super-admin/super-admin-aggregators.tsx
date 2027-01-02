"use client"

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { motion } from 'framer-motion'
import {
  Users,
  Plus,
  Search,
  Edit,
  CheckCircle,
  XCircle,
  Eye,
  AlertCircle,
  TrendingUp,
  User,
  Mail,
  Phone,
  Building,
  MapPin,
  Activity,
  Calendar,
  X,
  Trash2,
  UserCheck,
  Percent,
  Share2,
  Filter,
  Check,
  ExternalLink,
  ChevronsUpDown,
  Download,
  Loader2
} from 'lucide-react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { TablePagination } from "@/components/ui/pagination"
import { CardSkeleton, TableSkeleton } from "@/components/ui/loading-skeleton"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"

import { useAuth } from '@/lib/auth'
import { useSuperAdminPermissions } from '@/lib/super-admin-permissions'
import { useCommissionRules } from '@/hooks/use-commissions'
import { AggregatorType, RuleStatus } from '@/lib/api-types'
import { useIsMobile } from '@/hooks/use-mobile'
import { MobileAggregatorCard, MobileAggregatorToolbar } from './MobileAggregators'
import { AggregatorTableScroll } from './AggregatorTableScroll'
import { PayoutSlabCell } from './PayoutSlabCell'
import { AddAggregatorDialog } from './dialogs/AddAggregatorDialog'
import { AddTeamMemberDialog } from './dialogs/AddTeamMemberDialog'
import { AssignReferralSourceDialog } from './dialogs/AssignReferralSourceDialog'
import { ExportAggregatorsModal } from './dialogs/ExportAggregatorsModal'
import { useAggregators, useSearchAggregators, useUpdateAggregatorProfile } from '@/hooks/use-aggregators'
import { useAllOmsReferrals } from '@/hooks/use-oms-referrals'
import { useUpdateUser } from '@/hooks/use-users'
import { AggregatorProfile } from '@/lib'
import { aggregatorProfileApi } from '@/lib/aggregator-api'
import { exportAggregatorsExcel } from '@/lib/exporter'
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { useAdminApplicationOptions } from '@/hooks/use-admin-applications'
import { navigationPaths } from '@/lib/navigation'

const joinDateFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })

function ApplicationCountCell({ companyId, companyName, options }: {
  companyId?: number
  companyName: string
  options: ReturnType<typeof useAdminApplicationOptions>
}) {
  const valid = !!companyId && Number.isSafeInteger(companyId) && companyId > 0
  const { data, error } = options
  if (!valid) return <span className="text-muted-foreground">—</span>
  const count = data?.companies.find(company => Number(company.id) === companyId)?.submitted ?? 0
  return (
    <Link
      href={navigationPaths.superAdmin.applications + '?companyId=' + companyId + '&period=all'}
      target="_blank" rel="noopener noreferrer" prefetch={false}
      aria-label={`Open applications for ${companyName} in a new tab`}
      className="inline-flex items-center gap-1 rounded text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span>{data ? `${count} submitted` : error ? 'View applications' : 'Loading…'}</span>
      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
    </Link>
  )
}

export function SuperAdminAggregators() {
  const isMobile = useIsMobile()
  const [cards, setCards] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE')
  const queryClient = useQueryClient()
  const [filterSourcing, setFilterSourcing] = useState<string>('ALL')
  const [isSourceOpen, setIsSourceOpen] = useState(false)
  const [selectedAggregator, setSelectedAggregator] = useState<AggregatorProfile | null>(null)

  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isOmsDialogOpen, setIsOmsDialogOpen] = useState(false)
  const [isAssignReferralDialogOpen, setIsAssignReferralDialogOpen] = useState(false)
  const [selectedAggregatorForReferral, setSelectedAggregatorForReferral] = useState<AggregatorProfile | null>(null)
  const [isAddTeamMemberDialogOpen, setIsAddTeamMemberDialogOpen] = useState(false)
  const [selectedAggregatorForTeam, setSelectedAggregatorForTeam] = useState<AggregatorProfile | null>(null)

  const [isTeamMembersDialogOpen, setIsTeamMembersDialogOpen] = useState(false)
  const [selectedTeamMembers, setSelectedTeamMembers] = useState<any[]>([])
  const [selectedCompanyName, setSelectedCompanyName] = useState<string>("")

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [isExporting, setIsExporting] = useState(false)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  const tableTopRef = useRef<HTMLDivElement | null>(null)
  const { mutate: updateUserStatus } = useUpdateUser()
  const updateAggHook = useUpdateAggregatorProfile()
  const { role } = useAuth()
  const { canDelete, canEditProfiles, canEditSlabs: permCanEditSlabs } = useSuperAdminPermissions()
  const applicationOptions = useAdminApplicationOptions(role === 'super_admin')
  const canEditSlabs = role === 'super_admin' && permCanEditSlabs
  const { data: payoutRules, isLoading: loadingSlabs } = useCommissionRules({
    limit: 100,
    filters: { status: RuleStatus.ACTIVE, aggregatorType: AggregatorType.CHANNEL_PARTNER, productType: 'Payout Slab' },
    enabled: canEditSlabs,
  })
  const slabs = useMemo(() => (payoutRules?.data ?? [])
    .filter(rule => rule.productType === 'Payout Slab')
    .sort((a, b) => a.commissionRate - b.commissionRate), [payoutRules])
  const { toast } = useToast()

  // Load OMS referrals list for sourcing filter
  const { data: omsData } = useAllOmsReferrals({ limit: 500 })
  const omsStaffList = omsData?.items || []

  const getSourcingLabel = (value: string) => {
    if (value === 'ALL') return 'All'
    if (value === 'UNASSIGNED') return 'Not Assigned'
    if (value === 'DIRECT') return 'Direct'
    if (value === 'AGGREGATOR') return 'Channel Partner'
    if (value === 'OMS') return 'All OMS Staff'
    if (value.startsWith('OMS:')) {
      const empId = value.replace('OMS:', '')
      const emp = omsStaffList.find((e: any) => e.omsEmployeeId === empId)
      return emp?.employeeName || 'OMS Staff'
    }
    return value
  }

  const sourcePicker = (selected: string, choose: (value: string) => void) => (
    <Command className="bg-card text-foreground">
      <CommandInput
        placeholder="Search source, staff name or code..."
        className="h-9 text-xs"
      />
      <CommandList className="max-h-80">
        <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
          No matching source found.
        </CommandEmpty>
        <CommandGroup>
          <CommandItem
            value="ALL All Sources Sabhi"
            onSelect={() => choose('ALL')}
            className="text-xs cursor-pointer"
          >
            <Check
              className={`mr-2 h-3.5 w-3.5 ${
                selected === 'ALL' ? 'opacity-100 text-primary' : 'opacity-0'
              }`}
            />
            All Sources (Sabhi)
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="General">
          {[
            { value: 'UNASSIGNED', keywords: 'unassigned not assigned', label: '⚠️ Not Assigned (+ Assign)' },
            { value: 'DIRECT', keywords: 'direct signup', label: 'Direct Signup' },
            { value: 'AGGREGATOR', keywords: 'aggregator channel partner referral dsa', label: 'Channel Partner Referral' },
            { value: 'OMS', keywords: 'oms all sales staff', label: 'All Sales / OMS Staff' },
          ].map((opt) => (
            <CommandItem
              key={opt.value}
              value={`${opt.value} ${opt.keywords} ${opt.label}`}
              onSelect={() => choose(opt.value)}
              className="text-xs cursor-pointer"
            >
              <Check
                className={`mr-2 h-3.5 w-3.5 ${
                  selected === opt.value ? 'opacity-100 text-primary' : 'opacity-0'
                }`}
              />
              {opt.label}
            </CommandItem>
          ))}
        </CommandGroup>
        {omsStaffList.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading={`By OMS Staff Member (${omsStaffList.length})`}>
              {omsStaffList.map((emp) => {
                const itemVal = `OMS:${emp.omsEmployeeId}`
                const isSelected = selected === itemVal
                return (
                  <CommandItem
                    key={emp._id}
                    value={`${emp.employeeName} ${emp.employeeCode || ''} ${emp.referralCode || ''} ${emp.omsEmployeeId}`}
                    onSelect={() => choose(itemVal)}
                    className="text-xs cursor-pointer flex items-center justify-between"
                  >
                    <div className="flex items-center min-w-0 flex-1">
                      <Check
                        className={`mr-2 h-3.5 w-3.5 shrink-0 ${
                          isSelected ? 'opacity-100 text-primary' : 'opacity-0'
                        }`}
                      />
                      <span className="truncate">👤 {emp.employeeName}</span>
                    </div>
                    {(emp.employeeCode || emp.referralCode) && (
                      <span className="ml-2 text-[10px] font-mono text-muted-foreground shrink-0">
                        {emp.employeeCode || emp.referralCode}
                      </span>
                    )}
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </Command>
  )

  // Debounce the search term so we don't fire API on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm)
      setPage(1) // reset to page 1 on new search
    }, 350)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const isSearching = debouncedSearch.trim().length > 0
  const isSourcingFilterActive = filterSourcing !== 'ALL'

  // If a sourcing filter is active, fetch up to 500 items so we can filter across the entire list accurately
  const queryPage = isSourcingFilterActive ? 1 : page
  const queryLimit = isSourcingFilterActive ? 500 : pageSize

  const {
    data: allData,
    isLoading: isAllLoading,
    isError: isAllError,
    error: allError,
    refetch: refetchAll,
  } = useAggregators({ page: queryPage, limit: queryLimit, status: filterStatus, enabled: !isSearching })

  const {
    data: searchData,
    isLoading: isSearchLoading,
    isError: isSearchError,
    error: searchError,
    refetch: refetchSearch,
  } = useSearchAggregators(debouncedSearch, { page: queryPage, limit: queryLimit, status: filterStatus, enabled: isSearching })

  const data = isSearching ? searchData : allData
  const isTableLoading = isSearching ? isSearchLoading : isAllLoading
  const isError = isSearching ? isSearchError : isAllError
  const error = isSearching ? searchError : allError
  const refetch = isSearching ? refetchSearch : refetchAll

  // Filter aggregators by selected sourcing filter
  const { aggregators, total } = useMemo(() => {
    const rawResults: AggregatorProfile[] = data?.results || []

    if (!isSourcingFilterActive) {
      return {
        aggregators: rawResults,
        total: data?.count || 0,
      }
    }

    const filtered = rawResults.filter((item) => {
      const hasOms = item.sourcingType === 'OMS' || !!item.omsReferredBy || !!item.omsReferral
      const hasPartner = item.sourcingType === 'AGGREGATOR' || !!item.referredByAggregatorId || !!item.referredByReferralCode
      const isDirect = item.sourcingType === 'DIRECT'

      if (filterSourcing === 'UNASSIGNED') {
        return !hasOms && !hasPartner && !isDirect
      }
      if (filterSourcing === 'DIRECT') {
        return isDirect
      }
      if (filterSourcing === 'AGGREGATOR') {
        return hasPartner
      }
      if (filterSourcing === 'OMS') {
        return hasOms
      }
      if (filterSourcing.startsWith('OMS:')) {
        const empId = filterSourcing.replace('OMS:', '')
        return item.omsReferredBy === empId || item.omsReferral?._id === empId
      }
      return true
    })

    const startIndex = (page - 1) * pageSize
    const paged = filtered.slice(startIndex, startIndex + pageSize)

    return {
      aggregators: paged,
      total: filtered.length,
    }
  }, [data, isSourcingFilterActive, filterSourcing, page, pageSize])

  const activeCount = allData?.activeCount ?? 0
  const inactiveCount = allData?.inactiveCount ?? 0
  const isInactiveView = filterStatus === 'INACTIVE'

  // Metrics use the server-provided total counts, not the current page slice
  const metrics = useMemo(() => {
    return {
      totalAggregators: activeCount + inactiveCount,
      activeAggregators: activeCount,
      inactiveAggregators: inactiveCount,
    }
  }, [activeCount, inactiveCount])

  useEffect(() => {
    setPage(1)
  }, [filterSourcing])

  useEffect(() => {
    if (selectedAggregator) {
      const updated = aggregators.find((a: AggregatorProfile) => a._id === selectedAggregator._id)
      if (updated) setSelectedAggregator(updated)
    }
  }, [aggregators])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const getStatusColor = (status?: string) => {
    if (!status) return 'bg-muted/20 text-muted-foreground'
    switch (status.toUpperCase()) {
      case 'ACTIVE': return 'bg-green-500/20 text-green-400'
      case 'PENDING_APPROVAL': return 'bg-orange-500/20 text-orange-400'
      case 'SUSPENDED':
      case 'INACTIVE': return 'bg-red-500/20 text-red-400'
      default: return 'bg-muted/20 text-muted-foreground'
    }
  }

  const getKycStatusColor = (status?: string) => {
    if (!status) return 'bg-muted/20 text-muted-foreground'
    switch (status) {
      case 'PENDING': return 'bg-yellow-500/20 text-yellow-400'
      case 'RESUBMIT':
      case 'UNDER_REVIEW': return 'bg-orange-500/20 text-orange-400'
      case 'APPROVED': return 'bg-green-500/20 text-green-400'
      case 'REJECTED': return 'bg-red-500/20 text-red-400'
      default: return 'bg-muted/20 text-muted-foreground'
    }
  }

  // Server handles searching — just use results directly
  const filteredAggregators = aggregators

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    tableTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setPage(1)
    tableTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  // Robust lastLogin extraction: handles string entries
  const rawLastLogin = selectedAggregator?.user?.loginHistory?.at(-1)
  const lastLogin = typeof rawLastLogin === 'string' ? rawLastLogin : null

  const handleApprove = (userId: string | undefined) => {
    if (!userId || !canEditProfiles) return
    updateUserStatus(
      { id: userId, status: 'ACTIVE' },
      {
        onSuccess: () => {
          toast({
            title: 'Success',
            description: 'Aggregator approved successfully.',
          })
          queryClient.invalidateQueries({ queryKey: queryKeys.aggregators.all })
        },
        onError: (error: Error) => {
          toast({
            title: 'Error',
            description: error.message || 'Failed to approve aggregator.',
            variant: 'destructive',
          })
        },
      }
    )
  }

  const handleRestore = (userId: string | undefined) => {
    if (!userId || !canEditProfiles) return
    updateUserStatus(
      { id: userId, status: 'ACTIVE' },
      {
        onSuccess: () => {
          toast({
            title: 'Success',
            description: 'Aggregator restored successfully.',
          })
          queryClient.invalidateQueries({ queryKey: queryKeys.aggregators.all })
        },
        onError: (error: Error) => {
          toast({
            title: 'Error',
            description: error.message || 'Failed to restore aggregator.',
            variant: 'destructive',
          })
        },
      }
    )
  }

  const handleReject = (userId: string | undefined) => {
    if (!userId || !canDelete) return
    updateUserStatus(
      { id: userId, status: 'INACTIVE' },
      {
        onSuccess: () => {
          toast({
            title: 'Success',
            description: 'Aggregator deleted successfully.',
          })
          queryClient.invalidateQueries({ queryKey: queryKeys.aggregators.all })
        },
        onError: (error: Error) => {
          toast({
            title: 'Error',
            description: error.message || 'Failed to delete aggregator.',
            variant: 'destructive',
          })
        },
      }
    )
  }

  const handleExportExcel = async (selectedColumns?: string[]) => {
    if (isExporting) return
    setIsExporting(true)
    try {
      const allProfiles = await aggregatorProfileApi.exportAll({ status: filterStatus })

      const matchesSource = (item: AggregatorProfile) => {
        if (filterSourcing === 'ALL') return true
        const hasOms = item.sourcingType === 'OMS' || !!item.omsReferredBy || !!item.omsReferral
        const hasPartner = item.sourcingType === 'AGGREGATOR' || !!item.referredByAggregatorId || !!item.referredByReferralCode
        const isDirect = item.sourcingType === 'DIRECT'

        if (filterSourcing === 'UNASSIGNED') return !hasOms && !hasPartner && !isDirect
        if (filterSourcing === 'DIRECT') return isDirect
        if (filterSourcing === 'AGGREGATOR') return hasPartner
        if (filterSourcing === 'OMS') return hasOms
        if (filterSourcing.startsWith('OMS:')) {
          const empId = filterSourcing.replace('OMS:', '')
          return item.omsReferredBy === empId || item.omsReferral?._id === empId
        }
        return true
      }

      const q = debouncedSearch.trim().toLowerCase()
      const filtered = allProfiles.filter((item) => {
        if (!matchesSource(item)) return false
        if (!q) return true
        return [
          item.companyName,
          item.user?.username,
          item.user?.email,
          item.user?.contact,
          item.referralCode,
          item.companyId != null ? String(item.companyId) : '',
          item.panNumber,
          item.gstNumber,
          item.city,
          item.state,
        ].some((val) => (val || '').toLowerCase().includes(q))
      })

      if (filtered.length === 0) {
        toast({
          title: 'No records to export',
          description: 'No aggregators matched the current filter.',
          variant: 'destructive',
        })
        return
      }

      const companyCountMap = new Map<number, number>()
      for (const c of applicationOptions.data?.companies ?? []) {
        companyCountMap.set(Number(c.id), c.submitted ?? 0)
      }

      const exportRows = filtered.map((agg) => {
        const matchedSlab = slabs.find((rule) => rule.id === agg.commissionRuleId)
        const rate = matchedSlab?.commissionRate ?? agg.fixedCommissionPercent
        const slabLabel =
          agg.aggregatorType === 'CHANNEL_PARTNER' || agg.aggregatorType === 'SOURCER'
            ? rate == null
              ? 'Not set'
              : matchedSlab
                ? `${rate}% ${matchedSlab.ruleName}`
                : `${rate}%`
            : agg.fixedCommissionPercent != null
              ? `${agg.fixedCommissionPercent}%`
              : ''

        const omsSubmitted =
          agg.companyId && companyCountMap.has(Number(agg.companyId))
            ? companyCountMap.get(Number(agg.companyId))
            : agg.totalApplicationsSubmitted ?? 0

        return {
          profile: agg,
          slabLabel,
          omsApplicationsSubmitted: omsSubmitted,
        }
      })

      exportAggregatorsExcel(exportRows, {
        statusLabel: isInactiveView ? 'deleted' : 'active',
        selectedColumns,
      })

      toast({
        title: 'Export Complete',
        description: `Exported ${exportRows.length} aggregator${exportRows.length === 1 ? '' : 's'} with full profile details to Excel.`,
      })
    } catch (err: any) {
      toast({
        title: 'Export Failed',
        description: err?.message || 'Could not export aggregators to Excel.',
        variant: 'destructive',
      })
    } finally {
      setIsExporting(false)
    }
  }

  const MetricCard = ({ title, value, icon: Icon, color, subtitle, className }: any) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <Card className={`professional-card hover-lift ${color}`}>
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-start sm:items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">{title}</p>
              <p className="text-xl sm:text-2xl font-bold text-foreground mt-1 sm:mt-2">{value}</p>
              {subtitle && (
                <p className="text-[10px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">{subtitle}</p>
              )}
            </div>
            <div className={`w-8 h-8 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 ml-2 ${color}`}>
              <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )

  const showCards = isMobile && cards
  const ResultsContainer = isMobile ? 'div' : Card

  if (isError) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Error Loading Aggregators
          </h3>
          <p className="text-muted-foreground">{(error as Error)?.message}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 md:space-y-8">
      {isMobile && (
        <MobileAggregatorToolbar
          filters={{ status: filterStatus, source: filterSourcing }}
          onApply={({ status, source }) => {
            setFilterStatus(status)
            setFilterSourcing(source)
            setPage(1)
          }}
          sourcePicker={sourcePicker} sourceLabel={getSourcingLabel}
          search={searchTerm} onSearch={setSearchTerm}
          cards={cards} onViewChange={setCards}
          canAdd={canEditProfiles}
          onAdd={() => setIsAddDialogOpen(true)}
          onExport={() => setIsExportModalOpen(true)}
          isExporting={isExporting}
          total={total} activeCount={activeCount} inactiveCount={inactiveCount}
        />
      )}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="hidden md:flex md:flex-row items-start md:items-center justify-between gap-4"
      >
        <div className="w-full md:w-auto">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Aggregator Management</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">
            {isInactiveView
              ? 'View and restore inactive aggregators'
              : 'Manage and monitor active aggregators'
            }
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto mt-2 md:mt-0">
          <Button
            variant="outline"
            onClick={() => setIsExportModalOpen(true)}
            disabled={isExporting}
            className="gap-2"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {isExporting ? 'Exporting...' : 'Export Excel'}
          </Button>

          {!isInactiveView && canEditProfiles && (
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
              onClick={() => setIsAddDialogOpen(true)}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add New Aggregator
            </Button>
          )}

          <Button
            className={
              isInactiveView
                ? 'bg-green-500 hover:bg-green-600 text-foreground'
                : 'bg-red-500 hover:bg-red-600 text-foreground'
            }
            onClick={() => {
              setPage(1)
              setFilterStatus(isInactiveView ? 'ACTIVE' : 'INACTIVE')
            }}
          >
            {isInactiveView ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Active Aggregators
                {metrics.activeAggregators > 0 && (
                  <Badge className="ml-2 bg-foreground/20 text-foreground border-none">
                    {metrics.activeAggregators}
                  </Badge>
                )}
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 mr-2" />
                Deleted Aggregators
                {metrics.inactiveAggregators > 0 && (
                  <Badge className="ml-2 bg-foreground/20 text-foreground border-none">
                    {metrics.inactiveAggregators}
                  </Badge>
                )}
              </>
            )}
          </Button>
        </div>
      </motion.div>

      {/* Metrics Cards */}
      {!isMobile && !isInactiveView && (
        <>
          {isTableLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              <CardSkeleton headerLines={2} bodyHeight={20} />
              <CardSkeleton headerLines={2} bodyHeight={20} />
              <div className="col-span-2 md:col-span-1 lg:col-span-1">
                <CardSkeleton headerLines={2} bodyHeight={20} />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              <MetricCard
                title="Total Aggregators"
                value={metrics.totalAggregators}
                icon={Users}
                color="metric-card-primary"
                subtitle=""
              />
              <MetricCard
                title="Active Aggregators"
                value={metrics.activeAggregators}
                icon={CheckCircle}
                color="metric-card-success"
                subtitle=""
              />
              <MetricCard
                title="Deleted Aggregators"
                value={metrics.inactiveAggregators}
                icon={AlertCircle}
                color="metric-card-warning"
                className="col-span-2 md:col-span-1 lg:col-span-1"
                subtitle=""
              />
            </div>
          )}
        </>
      )}

      {/* Aggregators Table */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <ResultsContainer className={isMobile ? 'min-w-0' : 'bg-card border-border'}>
          <CardHeader className="hidden md:flex">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="w-full md:w-auto">
                <CardTitle className="text-foreground">
                  {isInactiveView
                    ? 'Deleted Aggregators'
                    : 'Active Aggregators'
                  }
                </CardTitle>
                <CardDescription className="text-muted-foreground mt-1">
                  Complete list of  {isInactiveView ? 'deleted aggregators' : 'active aggregators and their performance'}
                </CardDescription>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
                {/* Sourced By Filter (Searchable Autocomplete Combobox) */}
                <div className="flex items-center gap-1.5">
                  <Popover open={isSourceOpen} onOpenChange={setIsSourceOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={isSourceOpen}
                        className="w-full sm:w-[220px] lg:w-[250px] justify-between bg-background border-border text-foreground hover:bg-background/90 h-10 px-3 text-xs font-normal"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Filter className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="text-muted-foreground text-[11px]">Source:</span>
                          <span className="font-medium truncate text-xs">
                            {getSourcingLabel(filterSourcing)}
                          </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="end"
                      className="w-[300px] sm:w-[320px] p-0 bg-card border-border text-foreground"
                    >
                      {sourcePicker(filterSourcing, value => {
                        setFilterSourcing(value)
                        setPage(1)
                        setIsSourceOpen(false)
                      })}
                    </PopoverContent>
                  </Popover>

                  {filterSourcing !== 'ALL' && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setFilterSourcing('ALL')
                        setPage(1)
                      }}
                      className="h-10 px-2 text-xs text-muted-foreground hover:text-foreground"
                      title="Clear source filter"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>

                {/* Search Input */}
                <div className="relative w-full sm:w-[240px] lg:w-[280px]">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="Search aggregators..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-background border-border text-foreground w-full h-10 text-xs"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="min-w-0 max-md:p-0">
            <div ref={tableTopRef} />
            <div>
              {isTableLoading ? (
                isMobile ? <CardSkeleton headerLines={2} bodyHeight={200} /> : <TableSkeleton columns={11} rows={pageSize} />
              ) : showCards ? (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-3">
                  {filteredAggregators.map(partner => (
                    <MobileAggregatorCard key={partner._id} partner={partner}
                      applications={<ApplicationCountCell companyId={partner.companyId} companyName={partner.companyName} options={applicationOptions} />}
                      payout={<PayoutSlabCell partner={partner} slabs={slabs} loading={loadingSlabs} editable={canEditSlabs} />}
                      commission={formatCurrency(partner.totalCommissionEarned || 0)}
                      joined={partner.createdAt ? joinDateFormat.format(new Date(partner.createdAt)) : '-'}
                      onReferral={() => {
                        if (!canEditProfiles) return
                        setSelectedAggregatorForReferral(partner)
                        setIsAssignReferralDialogOpen(true)
                      }}
                      onView={() => { setSelectedAggregator(partner); setIsViewDialogOpen(true) }}
                      onEnableOms={() => {
                        if (!canEditProfiles) return
                        setSelectedAggregator(partner)
                        setIsOmsDialogOpen(true)
                      }}
                      canDelete={canDelete}
                      canEditProfiles={canEditProfiles}
                      onDelete={() => handleReject(partner.user?._id)}
                      onRestore={() => handleRestore(partner.user?._id)}
                    />
                  ))}
                </div>
              ) : (
                <AggregatorTableScroll key={JSON.stringify([page, pageSize, debouncedSearch, filterSourcing, filterStatus])}>
                  <div className="grid grid-cols-[minmax(170px,1.6fr)_132px_minmax(110px,1fr)_90px_94px_125px_124px_96px_94px_60px_136px] gap-2 py-4 px-4 bg-muted/50 rounded-t-lg font-medium text-muted-foreground text-sm">
                    <div>Aggregator</div>
                    <div>Type</div>
                    <div>Sourced By</div>
                    <div>Total Applications</div>
                    <div>Total Commission</div>
                    <div>Payout Slab</div>
                    <div>KYC Status</div>
                    <div>Join Date</div>
                    <div>Account Status</div>
                    <div>OMS Status</div>
                    <div className="text-center">Actions</div>
                  </div>
                  <div className="space-y-1">
                    {filteredAggregators.map((aggregator, index) => (
                      <motion.div
                        key={aggregator._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="grid grid-cols-[minmax(170px,1.6fr)_132px_minmax(110px,1fr)_90px_94px_125px_124px_96px_94px_60px_136px] gap-2 py-4 px-4 bg-card/30 hover:bg-card/50 rounded border-b border-border items-center"
                      >
                        <div className="flex min-w-0 flex-col">
                          <p className="text-foreground font-medium truncate max-w-[200px]" title={aggregator.companyName}>
                            {aggregator.companyName}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">{aggregator.user?.email}</p>
                        </div>
                        <div>
                          {aggregator.aggregatorType === 'SOURCER' ? (
                            <Badge className="bg-green-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-green-500/30 transition-all text-[10px] px-2 h-5 font-semibold">
                              <UserCheck className="w-3 h-3 mr-1" />
                              Sourcer
                            </Badge>
                          ) : aggregator.aggregatorType === 'CHANNEL_PARTNER' ? (
                            <Badge className="bg-orange-500/20 text-orange-400 border border-orange-500/30 hover:bg-orange-500/30 transition-all text-[10px] px-2 h-5 font-semibold">
                              <Building className="w-3 h-3 mr-1" />
                              Channel Partner
                            </Badge>
                          ) : (
                            <Badge className="bg-muted text-muted-foreground border border-border text-[10px] px-2 h-5">
                              Not Set
                            </Badge>
                          )}
                        </div>
                        <div>
                          {aggregator.sourcingType === 'OMS' || aggregator.omsReferredBy || aggregator.omsReferral ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  disabled={!canEditProfiles}
                                  onClick={() => {
                                    if (!canEditProfiles) return
                                    setSelectedAggregatorForReferral(aggregator)
                                    setIsAssignReferralDialogOpen(true)
                                  }}
                                  className={`text-left group inline-flex max-w-full ${!canEditProfiles ? 'cursor-default' : ''}`}
                                >
                                  <Badge className="bg-purple-500/20 text-purple-400 border border-purple-500/30 hover:bg-purple-500/30 transition-all text-[10px] px-2 py-0.5 cursor-pointer flex items-center gap-1 font-medium max-w-full">
                                    <UserCheck className="w-3 h-3 flex-shrink-0" />
                                    <span className="truncate">
                                      {aggregator.omsReferral?.employeeName || aggregator.omsReferredBy || 'OMS Staff'}
                                    </span>
                                  </Badge>
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="font-semibold">{aggregator.omsReferral?.employeeName || aggregator.omsReferredBy || 'OMS Staff'}</p>
                                <p className="text-xs text-muted-foreground">Code: {aggregator.omsReferral?.referralCode || aggregator.omsReferredBy}</p>
                                {aggregator.omsReferral?.designation && (
                                  <p className="text-[11px] text-muted-foreground">{aggregator.omsReferral.designation}</p>
                                )}
                                <p className="text-[10px] text-primary mt-1">Click to view/change referral source</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : aggregator.sourcingType === 'AGGREGATOR' || aggregator.referredByAggregatorId || aggregator.referredByReferralCode ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  disabled={!canEditProfiles}
                                  onClick={() => {
                                    if (!canEditProfiles) return
                                    setSelectedAggregatorForReferral(aggregator)
                                    setIsAssignReferralDialogOpen(true)
                                  }}
                                  className={`text-left group inline-flex max-w-full ${!canEditProfiles ? 'cursor-default' : ''}`}
                                >
                                  <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30 transition-all text-[10px] px-2 py-0.5 cursor-pointer flex items-center gap-1 font-medium max-w-full">
                                    <Building className="w-3 h-3 flex-shrink-0" />
                                    <span className="truncate">
                                      {aggregator.referredByAggregator?.companyName || aggregator.referredByReferralCode || 'Partner'}
                                    </span>
                                  </Badge>
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="font-semibold">{aggregator.referredByAggregator?.companyName || 'Channel Partner'}</p>
                                <p className="text-xs text-muted-foreground">Code: {aggregator.referredByReferralCode || aggregator.referredByAggregator?.referralCode}</p>
                                {aggregator.referredByAggregator?.user?.email && (
                                  <p className="text-[11px] text-muted-foreground">{aggregator.referredByAggregator.user.email}</p>
                                )}
                                <p className="text-[10px] text-primary mt-1">Click to view/change referral source</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                {canEditProfiles ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAggregatorForReferral(aggregator)
                                      setIsAssignReferralDialogOpen(true)
                                    }}
                                    className="text-[11px] text-muted-foreground hover:text-primary transition-colors inline-flex items-center gap-1 py-0.5 px-2 rounded hover:bg-muted/40 border border-dashed border-border"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Assign</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-muted-foreground">Unassigned</span>
                                )}
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>No referral source assigned.</p>
                                {canEditProfiles && (
                                  <p className="text-xs text-muted-foreground">Click to assign an OMS Staff or Referring Partner.</p>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                        <ApplicationCountCell companyId={aggregator.companyId} companyName={aggregator.companyName} options={applicationOptions} />
                        <div className="text-foreground">
                          {(aggregator.totalCommissionEarned || 0) > 0 ? formatCurrency(aggregator.totalCommissionEarned || 0) : '₹0'}
                        </div>
                        <PayoutSlabCell partner={aggregator} slabs={slabs} loading={loadingSlabs} editable={canEditSlabs} />
                        <Link
                          href={`/super-admin/aggregators/profile/${aggregator._id}?tab=banking#kyc-verification`}
                          aria-label={`Review KYC for ${aggregator.companyName}: ${aggregator.kycStatus ?? 'PENDING'}`}
                          className="w-fit rounded-full hover:underline focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <Badge className={`${getKycStatusColor(aggregator.kycStatus ?? 'PENDING')} whitespace-nowrap px-2 py-1 text-[11px] hover:brightness-110`}>
                            {(aggregator.kycStatus ?? 'PENDING').replace(/_/g, ' ')}
                          </Badge>
                        </Link>
                        <div className="whitespace-nowrap text-sm tabular-nums text-foreground">
                          {aggregator.createdAt ? joinDateFormat.format(new Date(aggregator.createdAt)) : '-'}
                        </div>
                        <div>
                          <Badge className={getStatusColor(aggregator.user?.status)}>
                            {aggregator.user?.status}
                          </Badge>
                        </div>
                        {/* <div className="flex items-center gap-2">
                            <span className="text-foreground font-medium">
                              {aggregator.teamMemberUsers?.length || 0}
                            </span>
                            {(aggregator.teamMemberUsers?.length || 0) > 0 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedTeamMembers(aggregator.teamMemberUsers || [])
                                  setSelectedCompanyName(aggregator.companyName)
                                  setIsTeamMembersDialogOpen(true)
                                }}
                                className="text-primary hover:text-foreground hover:bg-muted h-7 w-7 p-0"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            )}
                          </div> */}
                        <div>
                          {aggregator.isOmsEnabled ? (
                            <Tooltip>
                              <TooltipTrigger>
                                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-green-500/20 border border-green-500/30">
                                  <CheckCircle className="w-5 h-5 text-green-400" />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>OMS Enabled</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  disabled={!canEditProfiles}
                                  onClick={() => {
                                    if (!canEditProfiles) return
                                    setSelectedAggregator(aggregator)
                                    setIsOmsDialogOpen(true)
                                  }}
                                  className={`flex items-center justify-center w-10 h-10 rounded-lg bg-orange-500/20 border border-orange-500/30 transition-all ${canEditProfiles ? 'hover:bg-orange-500/30' : 'opacity-70 cursor-default'}`}
                                >
                                  <XCircle className="w-5 h-5 text-orange-400" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{canEditProfiles ? 'Click to Enable OMS' : 'OMS Disabled (Super Admin Only)'}</p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center justify-center gap-2">
                            {aggregator.user?.status === 'INACTIVE' ? (
                              canEditProfiles ? (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="text-green-400 hover:text-foreground hover:bg-green-600/20 rounded-lg"
                                      onClick={() => handleRestore(aggregator.user?._id)}
                                    >
                                      <CheckCircle className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Restore Aggregator</p>
                                  </TooltipContent>
                                </Tooltip>
                              ) : (
                                <Badge variant="outline" className="text-[10px]">Inactive</Badge>
                              )
                            ) : (
                              // Normal actions for active aggregators
                              <>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedAggregator(aggregator)
                                        setIsViewDialogOpen(true)
                                      }}
                                      className="text-primary hover:text-foreground hover:bg-muted"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>View Profile</p>
                                  </TooltipContent>
                                </Tooltip>

                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      asChild
                                      className="text-accent hover:text-foreground hover:bg-muted"
                                    >
                                      <Link
                                        href={
                                          canEditProfiles
                                            ? `/super-admin/aggregators/profile/${aggregator?._id}`
                                            : `/super-admin/aggregators/profile/${aggregator?._id}?tab=banking#kyc-verification`
                                        }
                                      >
                                        <Edit className="w-4 h-4" />
                                      </Link>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>{canEditProfiles ? 'Edit Aggregator' : 'Review KYC'}</p>
                                  </TooltipContent>
                                </Tooltip>

                                {canDelete && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-300 hover:text-foreground hover:bg-red-600/20 rounded-lg"
                                        onClick={() => handleReject(aggregator.user?._id)}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Delete Aggregator</p>
                                    </TooltipContent>
                                  </Tooltip>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </AggregatorTableScroll>
              )}
            </div>

            {!isTableLoading && filterStatus === 'INACTIVE' && aggregators.length === 0 && (
              <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  No Deleted Aggregators
                </h3>
                <p className="text-muted-foreground">
                  All aggregators are currently active
                </p>
              </div>
            )}

            {!isTableLoading && filterStatus !== 'INACTIVE' && aggregators.length === 0 && (
              <div className="text-center py-12">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-60" />
                <h3 className="text-base font-semibold text-foreground mb-1">
                  No Aggregators Found
                </h3>
                <p className="text-xs text-muted-foreground mb-3">
                  {filterSourcing !== 'ALL'
                    ? `No aggregators found for source "${getSourcingLabel(filterSourcing)}".`
                    : isSearching
                    ? `No aggregators matching "${debouncedSearch}".`
                    : 'No aggregators available.'}
                </p>
                {(filterSourcing !== 'ALL' || isSearching) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => {
                      setFilterSourcing('ALL')
                      setSearchTerm('')
                      setPage(1)
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            )}

            {!isTableLoading && (
              <TablePagination
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                className="mt-4 max-md:flex-wrap max-md:[&>div]:flex-wrap"
              />
            )}
          </CardContent>
        </ResultsContainer>
      </motion.div>

      {/* View Aggregator Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={(val) => {
        // prevent closing when clicked outside or ESC in DialogContent by handling open state here as fallback
        setIsViewDialogOpen(val)
      }}>
        <DialogContent
          className="bg-background border border-border text-foreground max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl"
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogHeader className="border-b border-border/50 pb-4 flex justify-between items-center">
            <div>
              <DialogTitle className="text-2xl font-bold text-foreground">
                Aggregator Profile
              </DialogTitle>
              <DialogDescription className="text-muted-foreground text-sm">
                Comprehensive overview of aggregator performance and details
              </DialogDescription>
            </div>

            <DialogClose asChild>
              <button
                className="p-2 rounded hover:bg-muted transition"
                aria-label="Close"
                onClick={() => setIsViewDialogOpen(false)}
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </DialogClose>
          </DialogHeader>

          {selectedAggregator && (
            <div className="space-y-6 pt-4">

              {/* Status Badges Section */}
              <div className="flex gap-3 justify-between items-start">
                <div className="flex flex-wrap gap-2">
                  <Badge
                    className={`${getStatusColor(selectedAggregator.user?.status)} border px-4 py-1.5 text-sm font-semibold`}
                  >
                    {selectedAggregator.user?.status?.toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
                  </Badge>

                  <Badge
                    className={`${getKycStatusColor(selectedAggregator.kycStatus)} border px-4 py-1.5 text-sm font-semibold`}
                  >
                    KYC: {selectedAggregator.kycStatus}
                  </Badge>
                </div>

                {selectedAggregator.user?.status === "INACTIVE" && canEditProfiles && (
                  <div className="flex items-center space-x-4">
                    <Button
                      className="bg-green-500 hover:bg-green-600 text-foreground"
                      onClick={() => {
                        handleApprove(selectedAggregator.user?._id)
                        setIsViewDialogOpen(false)
                      }}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve Aggregator
                    </Button>

                    <Button
                      variant="outline"
                      className="border-red-500 text-red-400 hover:bg-red-500 hover:text-foreground"
                      onClick={() => {
                        handleReject(selectedAggregator.user?._id)
                        setIsViewDialogOpen(false)
                      }}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject Aggregator
                    </Button>
                  </div>
                )}
              </div>

              {/* Personal Information Card */}
              <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                <h3 className="text-lg font-semibold mb-4 text-primary flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Personal Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded-lg mt-1">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Username</p>
                      <p className="text-foreground font-semibold">{selectedAggregator.user?.username}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-purple-500/10 p-2 rounded-lg mt-1">
                      <Mail className="w-4 h-4 text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Email</p>
                      <p className="text-foreground font-semibold break-all">{selectedAggregator.user?.email}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-green-500/10 p-2 rounded-lg mt-1">
                      <Phone className="w-4 h-4 text-green-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Contact</p>
                      <p className="text-foreground font-semibold">{selectedAggregator.user?.contact || 'Not provided'}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-orange-500/10 p-2 rounded-lg mt-1">
                      <Building className="w-4 h-4 text-orange-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Company Name</p>
                      <p className="text-foreground font-semibold">{selectedAggregator.companyName || 'Not specified'}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-cyan-500/10 p-2 rounded-lg mt-1">
                      <UserCheck className="w-4 h-4 text-cyan-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Aggregator Type</p>
                      {selectedAggregator.aggregatorType === 'SOURCER' ? (
                        <Badge className="bg-green-500/20 text-emerald-400 border border-emerald-500/30">
                          <UserCheck className="w-3 h-3 mr-1" />
                          Sourcer
                        </Badge>
                      ) : selectedAggregator.aggregatorType === 'CHANNEL_PARTNER' ? (
                        <Badge className="bg-orange-500/20 text-orange-400 border border-orange-500/30">
                          <Building className="w-3 h-3 mr-1" />
                          Channel Partner
                        </Badge>
                      ) : (
                        <Badge className="bg-muted/50 text-muted-foreground border border-border">
                          Not Set
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-3 md:col-span-2">
                    <div className="bg-pink-500/10 p-2 rounded-lg mt-1">
                      <MapPin className="w-4 h-4 text-pink-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Address</p>
                      <p className="text-foreground font-semibold">{selectedAggregator.registeredAddress || 'Not provided'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sourcing & Referral Details */}
              <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-primary flex items-center gap-2">
                    <Share2 className="w-5 h-5" />
                    Sourcing & Referral Information
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-8 border-border hover:bg-muted"
                    onClick={() => {
                      setSelectedAggregatorForReferral(selectedAggregator)
                      setIsAssignReferralDialogOpen(true)
                    }}
                  >
                    <Edit className="w-3.5 h-3.5 mr-1" />
                    Assign / Change Referrer
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-muted/50 rounded-lg p-4 border border-border">
                    <p className="text-xs text-muted-foreground mb-1">Sourcing Channel</p>
                    <div className="mt-1">
                      {selectedAggregator.sourcingType === 'OMS' ? (
                        <Badge className="bg-purple-500/20 text-purple-400 border border-purple-500/30">
                          OMS Staff Referral
                        </Badge>
                      ) : selectedAggregator.sourcingType === 'AGGREGATOR' ? (
                        <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30">
                          Channel Partner Referral
                        </Badge>
                      ) : (
                        <Badge className="bg-muted text-muted-foreground border border-border">
                          Direct Onboarding
                        </Badge>
                      )}
                    </div>
                  </div>

                  {selectedAggregator.sourcingType === 'OMS' ? (
                    <>
                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <p className="text-xs text-muted-foreground mb-1">OMS Staff Member</p>
                        <p className="text-foreground font-semibold">
                          {selectedAggregator.omsReferral?.employeeName || 'OMS Employee'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {selectedAggregator.omsReferral?.designation || selectedAggregator.omsReferral?.employeeCode || 'OMS Staff'}
                        </p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <p className="text-xs text-muted-foreground mb-1">Referral Code Used</p>
                        <p className="text-foreground font-mono font-semibold">
                          {selectedAggregator.omsReferral?.referralCode || selectedAggregator.omsReferredBy || 'N/A'}
                        </p>
                      </div>
                    </>
                  ) : selectedAggregator.sourcingType === 'AGGREGATOR' ? (
                    <>
                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <p className="text-xs text-muted-foreground mb-1">Referring Partner</p>
                        <p className="text-foreground font-semibold">
                          {selectedAggregator.referredByAggregator?.companyName || 'Channel Partner'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {selectedAggregator.referredByAggregator?.user?.email || 'No email recorded'}
                        </p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <p className="text-xs text-muted-foreground mb-1">Referral Code Used</p>
                        <p className="text-foreground font-mono font-semibold">
                          {selectedAggregator.referredByReferralCode || selectedAggregator.referredByAggregator?.referralCode || 'N/A'}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="bg-muted/50 rounded-lg p-4 border border-border md:col-span-2 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">No Referral Linked</p>
                        <p className="text-sm text-foreground">
                          This partner onboarded directly. You can assign an OMS staff member or referring partner above.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">This Partner's Referral Code:</span>
                    <span className="text-sm font-mono font-bold text-accent">
                      {selectedAggregator.referralCode || 'Not Generated'}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Used when this partner invites sub-partners or team members.
                  </p>
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                <h3 className="text-lg font-semibold mb-4 text-purple-400 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Performance Metrics
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-muted/50 rounded-lg p-4 border border-border">
                    <p className="text-xs text-muted-foreground mb-2">Total Applications</p>
                    <p className="text-2xl font-bold text-primary">{selectedAggregator.totalApplicationsSubmitted || 0}</p>
                  </div>

                  <div className="bg-background/50 rounded-lg p-4 border border-border/50">
                    <p className="text-xs text-muted-foreground mb-2">Approved</p>
                    <p className="text-2xl font-bold text-green-400">{selectedAggregator.totalApplicationsApproved || 0}</p>
                  </div>

                  <div className="bg-background/50 rounded-lg p-4 border border-border/50">
                    <p className="text-xs text-muted-foreground mb-2">Conversion Rate</p>
                    <p className="text-2xl font-bold text-purple-400">
                      {selectedAggregator.conversionRate != null && selectedAggregator.conversionRate > 0
                        ? `${selectedAggregator.conversionRate.toFixed(1)}%`
                        : 'N/A'}
                    </p>
                  </div>

                  <div className="bg-background/50 rounded-lg p-4 border border-border/50">
                    <p className="text-xs text-muted-foreground mb-2">Commission Earned</p>
                    <p className="text-xl font-bold text-yellow-400">
                      {(selectedAggregator.totalCommissionEarned || 0) > 0
                        ? formatCurrency(selectedAggregator.totalCommissionEarned || 0)
                        : '₹0'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Commission Configuration — only if data exists */}
              {(selectedAggregator.fixedCommissionPercent != null || (selectedAggregator.lenderCommissions && selectedAggregator.lenderCommissions.length > 0)) && (
                <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                  <h3 className="text-lg font-semibold mb-4 text-blue-400 flex items-center gap-2">
                    <Percent className="w-5 h-5" />
                    Commission Configuration
                  </h3>

                  {/* Fixed Commission Rate */}
                  {selectedAggregator.fixedCommissionPercent != null && (
                    <div className="bg-muted/50 rounded-lg p-4 border border-border mb-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Fixed Commission Rate</p>
                        <p className="text-2xl font-bold text-blue-400">{selectedAggregator.fixedCommissionPercent}%</p>
                      </div>
                      <div className="bg-blue-500/10 p-3 rounded-lg">
                        <Percent className="w-6 h-6 text-blue-400" />
                      </div>
                    </div>
                  )}

                  {/* Lender-wise Commissions — only for channel partners with data */}
                  {selectedAggregator.lenderCommissions && selectedAggregator.lenderCommissions.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-foreground mb-3">Lender-wise Commission Overrides</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[280px] overflow-y-auto pr-1">
                        {selectedAggregator.lenderCommissions.map((lc) => (
                          <div
                            key={lc.lenderName}
                            className="flex items-center justify-between bg-background border border-border rounded-lg px-3 py-2"
                          >
                            <span className="text-sm text-foreground truncate mr-2" title={lc.lenderName}>
                              {lc.lenderName}
                            </span>
                            <span className="text-sm font-semibold text-blue-400 whitespace-nowrap">
                              {lc.commissionPercent}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Activity Timeline */}
              <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                <h3 className="text-lg font-semibold mb-4 text-green-400 flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Activity Timeline
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 bg-muted/50 p-4 rounded-lg border border-border">
                    <Calendar className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Join Date</p>
                      <p className="text-foreground font-semibold">
                        {selectedAggregator?.user?.createdAt
                          ? joinDateFormat.format(new Date(selectedAggregator.user.createdAt))
                          : 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-background/50 p-4 rounded-lg border border-border/30">
                    <Activity className="w-5 h-5 text-green-400" />
                    <div>
                      <p className="text-xs text-muted-foreground">Last Activity</p>
                      <p className="text-foreground font-semibold">
                        {lastLogin
                          ? new Date(lastLogin).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
                          : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer action buttons (shows only when selectedAggregator exists and is INACTIVE) */}
              {selectedAggregator && selectedAggregator.user?.status === 'INACTIVE' && canEditProfiles && (
                <div className="flex gap-4 pt-4 border-t border-border/50">
                  <Button
                    className="flex-1 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-600 text-foreground font-semibold py-3 shadow-lg shadow-green-500/20 transition-all duration-200"
                    onClick={() => {
                      handleApprove(selectedAggregator.user?._id)
                      setIsViewDialogOpen(false)
                    }}
                  >
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Approve Aggregator
                  </Button>
                  <Button
                    className="flex-1 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 text-foreground font-semibold py-3 shadow-lg shadow-red-500/20 transition-all duration-200"
                    onClick={() => {
                      handleReject(selectedAggregator.user?._id)
                      setIsViewDialogOpen(false)
                    }}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject Aggregator
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AddAggregatorDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        refetch={refetch}
      />

      <ExportAggregatorsModal
        open={isExportModalOpen}
        onOpenChange={setIsExportModalOpen}
        onExport={handleExportExcel}
        isExporting={isExporting}
        statusLabel={isInactiveView ? 'Deleted' : 'Active'}
      />

      <AssignReferralSourceDialog
        open={isAssignReferralDialogOpen}
        onOpenChange={setIsAssignReferralDialogOpen}
        aggregator={selectedAggregatorForReferral}
        onSuccess={() => {
          refetchAll()
          if (isSearching) {
            refetchSearch()
          }
        }}
      />

      {/* Enable OMS Confirmation Dialog */}
      <Dialog open={isOmsDialogOpen} onOpenChange={setIsOmsDialogOpen}>
        <DialogContent className="bg-background border border-border text-foreground max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground">
              Enable OMS
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Are you sure you want to enable OMS for <span className="font-semibold text-foreground">{selectedAggregator?.companyName}</span>?
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-3 mt-6">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setIsOmsDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 bg-primary hover:bg-primary/90"
              disabled={updateAggHook.isPending}
              onClick={async () => {
                if (selectedAggregator?._id) {
                  updateAggHook.mutate(
                    { id: selectedAggregator._id, isOmsEnabled: true },
                    {
                      onSuccess: async () => {
                        try {
                          // Create Company in OMS
                          const companyRes = await fetch(`${process.env.NEXT_PUBLIC_ADMIN_URL}/companies`, {
                            method: "POST",
                            headers: {
                              'Content-Type': 'application/json',
                              'companyid': String(selectedAggregator.companyId),
                            },
                            body: JSON.stringify({
                              name: selectedAggregator.companyName,
                              email: selectedAggregator.user?.email,
                              contactNumber: selectedAggregator.user?.contact,
                              companyId: selectedAggregator.companyId,
                            }),
                          });

                          if (!companyRes.ok) {
                            throw new Error("Company creation in OMS failed");
                          }

                          toast({
                            title: 'Success',
                            description: 'OMS Enabled Successfully',
                          })

                          setIsOmsDialogOpen(false)
                          setSelectedAggregator(null)
                          refetch()
                        } catch (error) {
                          toast({
                            title: 'Error',
                            description: error instanceof Error ? error.message : 'Failed to enable OMS',
                            variant: 'destructive',
                          })
                        }
                      },
                    }
                  )
                }
              }}
            >
              {updateAggHook.isPending ? 'Enabling...' : 'Yes, Enable'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* <AddTeamMemberDialog
        isOpen={isAddTeamMemberDialogOpen}
        onClose={() => {
          setIsAddTeamMemberDialogOpen(false)
          setSelectedAggregatorForTeam(null)
        }}
        aggregator={selectedAggregatorForTeam}
        refetch={refetch}
      /> */}

      {/* Team Members Dialog */}
      {/* <Dialog open={isTeamMembersDialogOpen} onOpenChange={setIsTeamMembersDialogOpen}>
        <DialogContent className="bg-background border-border text-foreground max-w-3xl max-h-[85vh]">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-2xl font-bold text-accent">
                  Team Members
                </DialogTitle>
                <DialogDescription className="text-muted-foreground mt-1">
                  <span className="font-semibold text-accent">{selectedCompanyName}</span> - {selectedTeamMembers.length} member{selectedTeamMembers.length !== 1 ? 's' : ''}
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsTeamMembersDialogOpen(false)}
                className="text-muted-foreground hover:text-foreground hover:bg-muted rounded-full"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </DialogHeader>

          <div className="space-y-4 mt-4 max-h-[60vh] overflow-y-auto pr-2">
            {selectedTeamMembers.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">No team members found</p>
              </div>
            ) : (
              selectedTeamMembers.map((member, index) => (
                <motion.div
                  key={member._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="bg-card/50 rounded-lg p-5 border border-border hover:border-cyan-500/50 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-full w-14 h-14 flex items-center justify-center border-2 border-cyan-500/30">
                        <User className="w-7 h-7 text-cyan-400" />
                      </div>

                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-semibold text-foreground">
                            {member.username}
                          </h3>
                          <Badge className={getStatusColor(member.status)}>
                            {member.status}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="flex items-center gap-2">
                            <div className="bg-purple-500/10 p-1.5 rounded">
                              <Mail className="w-3.5 h-3.5 text-purple-400" />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Email</p>
                              <p className="text-sm text-foreground font-medium truncate">
                                {member.email}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="bg-green-500/10 p-1.5 rounded">
                              <Phone className="w-3.5 h-3.5 text-green-400" />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Contact</p>
                              <p className="text-sm text-foreground font-medium">
                                {member.contact || 'N/A'}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div>
                          <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30">
                            {member.role?.replace(/_/g, ' ')}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          <style jsx>{`
      .overflow-y-auto::-webkit-scrollbar {
        width: 6px;
      }
      .overflow-y-auto::-webkit-scrollbar-track {
        background: rgba(31, 41, 55, 0.5);
        border-radius: 3px;
      }
      .overflow-y-auto::-webkit-scrollbar-thumb {
        background: rgba(75, 85, 99, 0.8);
        border-radius: 3px;
      }
      .overflow-y-auto::-webkit-scrollbar-thumb:hover {
        background: rgba(107, 114, 128, 1);
      }
    `}</style>
        </DialogContent>
      </Dialog> */}
    </div>
  )
}
