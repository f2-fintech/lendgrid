"use client"

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  GitBranch,
  IndianRupee,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react'

import { useAuth } from '@/lib/auth'
import {
  HierarchyFilterType,
  HierarchyNode,
} from '@/lib/hierarchy-api'
import {
  useHierarchyChildren,
  useHierarchyRoots,
  useHierarchySearch,
  useRefreshHierarchy,
} from '@/hooks/use-hierarchy'
import { capitalizeEachWord } from '@/lib/utils'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { CardSkeleton } from '@/components/ui/loading-skeleton'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

const PAGE_LIMIT = 20

const FILTER_OPTIONS: Array<{
  id: HierarchyFilterType
  label: string
  subtitle: string
  icon: React.ElementType
}> = [
  {
    id: 'OMS_STAFF',
    label: 'Sales / OMS Staff',
    subtitle: 'Staff roots and their partner downlines',
    icon: UserCheck,
  },
  {
    id: 'CHANNEL_PARTNER',
    label: 'Channel Partner',
    subtitle: 'Partners who referred at least one partner',
    icon: Building2,
  },
  {
    id: 'DIRECT',
    label: 'Direct',
    subtitle: 'Partners with no referrer and their downlines',
    icon: Users,
  },
]

const KYC_BADGE_MAP: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  approved: {
    label: 'KYC Approved',
    className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    icon: CheckCircle2,
  },
  pending: {
    label: 'KYC Pending',
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
    icon: Clock,
  },
  under_review: {
    label: 'Under Review',
    className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30',
    icon: Clock,
  },
  rejected: {
    label: 'KYC Rejected',
    className: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30',
    icon: XCircle,
  },
}

function getInitials(name?: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'LG'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatInr(amount?: number): string {
  const num = Number(amount || 0)
  if (isNaN(num) || num === 0) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num)
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '—'
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

interface TreeNodeRowProps {
  node: HierarchyNode
  depth: number
  expandedIds: Set<string>
  onToggleExpand: (nodeId: string) => void
  onSelectNode: (node: HierarchyNode) => void
  matchedIds: Set<string>
}

function TreeNodeRow({
  node,
  depth,
  expandedIds,
  onToggleExpand,
  onSelectNode,
  matchedIds,
}: TreeNodeRowProps) {
  const isExpanded = expandedIds.has(node.id)
  const hasChildren = node.directChildCount > 0
  const isMatched = matchedIds.has(node.id)

  const { data: childrenData, isLoading: isChildrenLoading } = useHierarchyChildren(
    node.id,
    node.nodeType,
    isExpanded && hasChildren,
  )

  const children = childrenData?.children ?? []
  const isStaff = node.nodeType === 'OMS_STAFF'
  const kycInfo = node.kycStatus ? KYC_BADGE_MAP[node.kycStatus] ?? KYC_BADGE_MAP.pending : null

  return (
    <div className="relative">
      <div
        className={`group flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-all cursor-pointer ${
          isMatched
            ? 'border-primary/60 bg-primary/10 ring-1 ring-primary/25'
            : 'border-border/80 bg-card hover:border-primary/40 hover:bg-muted/30'
        }`}
        onClick={() => onSelectNode(node)}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onToggleExpand(node.id)
              }}
              aria-label={isExpanded ? 'Collapse children' : 'Expand children'}
              className="w-7 h-7 rounded-lg border border-border/70 bg-background hover:bg-muted flex items-center justify-center shrink-0 transition-colors"
            >
              <motion.span
                animate={{ rotate: isExpanded ? 90 : 0 }}
                transition={{ duration: 0.18 }}
                className="inline-flex"
              >
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </motion.span>
            </button>
          ) : (
            <span className="w-7 h-7 flex items-center justify-center shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-border" />
            </span>
          )}

          <div
            className={`w-9 h-9 rounded-full border flex items-center justify-center text-xs font-semibold shrink-0 ${
              isStaff
                ? 'bg-primary/15 border-primary/30 text-primary'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {getInitials(node.name)}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm text-foreground truncate">
                {capitalizeEachWord(node.name)}
              </span>
              <Badge
                variant="outline"
                className={
                  isStaff
                    ? 'text-[10px] border-primary/30 bg-primary/10 text-primary'
                    : 'text-[10px] border-border bg-muted/50 text-muted-foreground'
                }
              >
                {isStaff ? 'Sales / OMS Staff' : 'Channel Partner'}
              </Badge>
              {!isStaff && kycInfo && (
                <Badge className={`border text-[10px] ${kycInfo.className}`}>
                  {kycInfo.label}
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground mt-0.5">
              {node.code && <span>Code: {node.code}</span>}
              {node.employeeCode && <span>Emp: {node.employeeCode}</span>}
              {node.companyId != null && <span>Company ID: {node.companyId}</span>}
              {isStaff && node.designation && <span>{node.designation}</span>}
              {!isStaff && node.referredByName && (
                <span className="truncate">Via: {node.referredByName}</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 pl-9 sm:pl-0">
          <div className="text-right hidden md:block pr-2">
            <p className="text-xs font-semibold text-foreground">
              {node.totalApplicationsSubmitted} apps
            </p>
            <p className="text-[11px] text-muted-foreground">
              {formatInr(node.totalDisbursedAmount)}
            </p>
          </div>
          <Badge
            variant="outline"
            className={`text-xs font-medium ${
              hasChildren
                ? 'border-primary/30 bg-primary/10 text-primary'
                : 'border-border text-muted-foreground'
            }`}
          >
            {node.directChildCount} {node.directChildCount === 1 ? 'partner' : 'partners'}
            {node.totalDownlineCount > node.directChildCount && (
              <span className="ml-1 opacity-75">({node.totalDownlineCount} total)</span>
            )}
          </Badge>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isExpanded && hasChildren && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-2 ml-4 sm:ml-6 pl-4 border-l-2 border-border/70 space-y-2">
              {isChildrenLoading ? (
                <div className="flex items-center gap-2 py-3 px-3 rounded-lg border border-dashed border-border text-xs text-muted-foreground">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  Loading downline partners...
                </div>
              ) : children.length === 0 ? (
                <div className="py-2 px-3 text-xs text-muted-foreground">
                  No active partners found under this node.
                </div>
              ) : (
                children.map((child) => (
                  <TreeNodeRow
                    key={`${child.nodeType}:${child.id}`}
                    node={child}
                    depth={depth + 1}
                    expandedIds={expandedIds}
                    onToggleExpand={onToggleExpand}
                    onSelectNode={onSelectNode}
                    matchedIds={matchedIds}
                  />
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function HierarchyTree() {
  const { loading: authLoading } = useAuth(['super_admin'])
  const [filter, setFilter] = useState<HierarchyFilterType>('OMS_STAFF')
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set())
  const [selectedNode, setSelectedNode] = useState<HierarchyNode | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const { data: rootsData, isLoading, isError, error, refetch } = useHierarchyRoots(
    filter,
    page,
    PAGE_LIMIT,
    !authLoading,
  )

  const {
    data: searchData,
    isLoading: isSearching,
    isError: isSearchError,
  } = useHierarchySearch(filter, debouncedSearch, !authLoading)

  const refreshHierarchy = useRefreshHierarchy()

  // Auto-expand ancestor paths returned by server search
  useEffect(() => {
    if (!debouncedSearch || !searchData?.matches?.length) return
    setExpandedIds((prev) => {
      const next = new Set(prev)
      for (const match of searchData.matches) {
        for (const ancId of match.ancestorIds) {
          next.add(ancId)
        }
      }
      return next
    })
  }, [debouncedSearch, searchData])

  const matchedIds = useMemo(() => {
    const set = new Set<string>()
    if (debouncedSearch && searchData?.matches) {
      for (const m of searchData.matches) {
        set.add(m.node.id)
      }
    }
    return set
  }, [debouncedSearch, searchData])

  // When searching, display the top-level root nodes on each match path (or the match itself if it is a root)
  const displayedRoots = useMemo(() => {
    if (!debouncedSearch) {
      return rootsData?.items ?? []
    }
    if (!searchData?.matches?.length) return []
    const seen = new Set<string>()
    const roots: HierarchyNode[] = []
    for (const m of searchData.matches) {
      const rootNode = m.ancestors.length > 0 ? m.ancestors[0] : m.node
      const key = `${rootNode.nodeType}:${rootNode.id}`
      if (!seen.has(key)) {
        seen.add(key)
        roots.push(rootNode)
      }
    }
    return roots
  }, [debouncedSearch, searchData, rootsData?.items])

  const handleFilterChange = (nextFilter: HierarchyFilterType) => {
    setFilter(nextFilter)
    setPage(1)
    setExpandedIds(new Set())
  }

  const handleToggleExpand = (nodeId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(nodeId)) next.delete(nodeId)
      else next.add(nodeId)
      return next
    })
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await refreshHierarchy(filter, page, PAGE_LIMIT)
    } finally {
      setIsRefreshing(false)
    }
  }

  const totalRoots = rootsData?.total ?? 0
  const totalPages = rootsData?.pages ?? 1
  const unknownReferrerItems = !debouncedSearch ? rootsData?.unknownReferrerItems ?? [] : []
  const startIdx = totalRoots === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1
  const endIdx = Math.min(page * PAGE_LIMIT, totalRoots)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2.5">
            <GitBranch className="w-7 h-7 text-primary" />
            Hierarchy Tree
          </h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">
            Explore multi-level partner onboarding chains across Sales/OMS Staff, Channel Partners, and Direct signups
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleRefresh}
          disabled={isRefreshing || isLoading}
          className="border-border bg-card text-foreground hover:bg-muted w-fit rounded-lg"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Main Tree Card */}
      <Card className="bg-card border-border">
        <CardHeader className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Three Filter Tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
              {FILTER_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const isActive = filter === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleFilterChange(opt.id)}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                      isActive
                        ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary/30'
                        : 'border-border bg-background/60 text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground leading-tight">
                        {opt.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Server Search */}
            <div className="relative w-full lg:w-80 shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search name, ID, emp code or OMS code..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-10 pl-9 pr-9 bg-background border-border text-foreground"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('')
                    setDebouncedSearch('')
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
            <span>
              {debouncedSearch
                ? `${searchData?.totalMatches ?? 0} match${(searchData?.totalMatches ?? 0) === 1 ? '' : 'es'} found`
                : `Showing ${startIdx}–${endIdx} of ${totalRoots} roots`}
            </span>
            <span>Click any row to view read-only details · Click chevron to expand downline</span>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {authLoading || isLoading || (debouncedSearch && isSearching) ? (
            <div className="space-y-3">
              <CardSkeleton headerLines={1} bodyHeight={48} />
              <CardSkeleton headerLines={1} bodyHeight={48} />
              <CardSkeleton headerLines={1} bodyHeight={48} />
            </div>
          ) : isError || isSearchError ? (
            <Alert className="bg-rose-500/10 border-rose-500/30">
              <AlertCircle className="h-4 w-4 text-rose-500" />
              <AlertDescription className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-500">
                <span>
                  {error instanceof Error ? error.message : 'Failed to load hierarchy data.'}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                  className="border-rose-500/30 text-rose-500 hover:bg-rose-500/10 w-fit"
                >
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          ) : displayedRoots.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-border rounded-xl bg-muted/10">
              <Sparkles className="w-10 h-10 text-primary/70 mx-auto mb-3" />
              <p className="text-foreground font-semibold">
                {debouncedSearch ? 'No matching nodes in this view' : 'No hierarchy roots found'}
              </p>
              <p className="text-muted-foreground text-sm mt-1">
                {debouncedSearch
                  ? 'Try another name, ID, employee code, or switch the root filter above.'
                  : 'There are currently no records under this filter.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {displayedRoots.map((root) => (
                <TreeNodeRow
                  key={`${root.nodeType}:${root.id}`}
                  node={root}
                  depth={0}
                  expandedIds={expandedIds}
                  onToggleExpand={handleToggleExpand}
                  onSelectNode={setSelectedNode}
                  matchedIds={matchedIds}
                />
              ))}
            </div>
          )}

          {/* Separate Unknown Referrer group under Direct filter */}
          {filter === 'DIRECT' && unknownReferrerItems.length > 0 && (
            <div className="pt-4 border-t border-border/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Unknown Referrer
                  </h3>
                  <Badge
                    variant="outline"
                    className="text-xs border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  >
                    {rootsData?.unknownReferrerCount ?? unknownReferrerItems.length}
                  </Badge>
                </div>
                <span className="text-xs text-muted-foreground">
                  Referrer missing or deleted (excluded from Direct count)
                </span>
              </div>
              <div className="space-y-2.5">
                {unknownReferrerItems.map((orphan) => (
                  <TreeNodeRow
                    key={`orphan-${orphan.id}`}
                    node={orphan}
                    depth={0}
                    expandedIds={expandedIds}
                    onToggleExpand={handleToggleExpand}
                    onSelectNode={setSelectedNode}
                    matchedIds={matchedIds}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Pagination */}
          {!debouncedSearch && totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-border/60">
              <span className="text-xs text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="border-border text-foreground"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="border-border text-foreground"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Read-only Node Detail Side Panel */}
      <Sheet open={Boolean(selectedNode)} onOpenChange={(open) => !open && setSelectedNode(null)}>
        <SheetContent className="bg-background border-border text-foreground sm:max-w-md overflow-y-auto">
          {selectedNode && (
            <>
              <SheetHeader className="text-left pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-full border flex items-center justify-center text-sm font-bold shrink-0 ${
                      selectedNode.nodeType === 'OMS_STAFF'
                        ? 'bg-primary/15 border-primary/30 text-primary'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {getInitials(selectedNode.name)}
                  </div>
                  <div className="min-w-0">
                    <SheetTitle className="text-lg font-bold text-foreground truncate">
                      {capitalizeEachWord(selectedNode.name)}
                    </SheetTitle>
                    <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                      {selectedNode.nodeType === 'OMS_STAFF'
                        ? 'Sales / OMS Staff Member'
                        : 'Channel Partner'}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <div className="space-y-5 py-5">
                {/* Identity & Status */}
                <div className="rounded-xl border border-border bg-card p-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">Type</span>
                    <Badge variant="outline" className="border-border text-foreground">
                      {selectedNode.nodeType === 'OMS_STAFF'
                        ? 'Sales / OMS Staff'
                        : 'Channel Partner'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">ID / Code</span>
                    <span className="font-mono text-xs text-foreground">
                      {selectedNode.code || selectedNode.employeeCode || selectedNode.id}
                    </span>
                  </div>

                  {selectedNode.companyId != null && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Company ID</span>
                      <span className="font-medium text-foreground">{selectedNode.companyId}</span>
                    </div>
                  )}

                  {selectedNode.employeeCode && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Employee Code</span>
                      <span className="font-medium text-foreground">{selectedNode.employeeCode}</span>
                    </div>
                  )}

                  {/* Hide KYC Status for staff nodes */}
                  {selectedNode.nodeType === 'CHANNEL_PARTNER' && (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">KYC Status</span>
                        {(() => {
                          const kyc =
                            KYC_BADGE_MAP[selectedNode.kycStatus || 'pending'] ??
                            KYC_BADGE_MAP.pending
                          return (
                            <Badge className={`border text-xs ${kyc.className}`}>
                              {kyc.label}
                            </Badge>
                          )
                        })()}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">Referred By</span>
                        <span className="text-xs font-medium text-foreground text-right">
                          {selectedNode.referredByName || 'Direct Signup'}
                        </span>
                      </div>
                    </>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">Joined</span>
                    <span className="text-xs text-foreground">
                      {formatDate(selectedNode.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Downline Counts */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-card p-3.5">
                    <p className="text-xs text-muted-foreground">Direct Downline</p>
                    <p className="text-2xl font-bold text-foreground mt-1">
                      {selectedNode.directChildCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-3.5">
                    <p className="text-xs text-muted-foreground">Total Downline</p>
                    <p className="text-2xl font-bold text-primary mt-1">
                      {selectedNode.totalDownlineCount}
                    </p>
                  </div>
                </div>

                {/* Application & Volume Metrics */}
                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {selectedNode.nodeType === 'OMS_STAFF'
                        ? "Direct partners' totals"
                        : 'Performance Metrics'}
                    </h4>
                    <FileText className="w-4 h-4 text-muted-foreground" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-lg bg-muted/40 border border-border/60 p-2.5">
                      <p className="text-[11px] text-muted-foreground">Applications</p>
                      <p className="text-base font-bold text-foreground mt-0.5">
                        {selectedNode.totalApplicationsSubmitted}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/40 border border-border/60 p-2.5">
                      <p className="text-[11px] text-muted-foreground">Approved</p>
                      <p className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {selectedNode.totalApplicationsApproved}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/40 border border-border/60 p-2.5">
                      <p className="text-[11px] text-muted-foreground">Disbursed</p>
                      <p className="text-sm font-bold text-primary mt-1 truncate">
                        {formatInr(selectedNode.totalDisbursedAmount)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
