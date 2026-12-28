"use client"

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  FileText, Search, Eye, Clock, Upload, AlertCircle, FileCheck, ChevronDown, CheckCircle, XCircle, Ban,
  AlertTriangle, Loader2, X, ImageIcon, User, Calendar, TrendingUp, IndianRupee, type LucideIcon
} from 'lucide-react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CardSkeleton, TableSkeleton } from '@/components/ui/loading-skeleton'
import { TablePagination } from '@/components/ui/pagination'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import {
  useAggregatorCommissionTransactions,
  useCommissionGroupSummaries,
  useUpdateCommissionStatus,
} from '@/hooks/use-commissions'
import { useAdminTicketCommissions } from '@/hooks/use-admin-applications'
import { useToast } from '@/hooks/use-toast'
import {
  CommissionGroupSummary,
  CommissionStatus,
  CommissionStatusBreakdown,
  CommissionTransaction,
  CommissionTransactionFilterInput,
} from '@/lib/api-types'
import { capitalizeEachWord, uploadToS3 } from '@/lib/utils'
import { buildHeaders } from '@/lib/http-client'

const MONTH_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'All months' },
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
]

const STATUS_BREAKDOWN_CONFIG: Array<{
  key: keyof CommissionStatusBreakdown
  status: CommissionStatus
  label: string
}> = [
    { key: 'calculated', status: CommissionStatus.CALCULATED, label: 'Calculated' },
    { key: 'approved', status: CommissionStatus.APPROVED, label: 'Approved' },
    { key: 'paid', status: CommissionStatus.PAID, label: 'Completed' },
    { key: 'disputed', status: CommissionStatus.DISPUTED, label: 'Disputed' },
    { key: 'rejected', status: CommissionStatus.REJECTED, label: 'Rejected' },
    { key: 'cancelled', status: CommissionStatus.CANCELLED, label: 'Cancelled' },
  ]

function getGroupKey(group: CommissionGroupSummary): string {
  return `${group.companyId}::${group.aggregatorId}::${group.aggregatorName ?? ''}`
}

interface AggregatorTransactionsPanelProps {
  group: CommissionGroupSummary
  isOpen: boolean
  page: number
  filters: CommissionTransactionFilterInput
  onPageChange: (page: number) => void
  formatCurrency: (amount: number) => string
  getStatusConfig: (status: string) => { color: string; icon: LucideIcon; bgColor: string }
  onStatusClick: (payout: CommissionTransaction) => void
  onViewClick: (payout: CommissionTransaction) => void
}

function AggregatorTransactionsPanel({
  group,
  isOpen,
  page,
  filters,
  onPageChange,
  formatCurrency,
  getStatusConfig,
  onStatusClick,
  onViewClick,
}: AggregatorTransactionsPanelProps) {
  const { data, isLoading, isError, error, refetch } = useAggregatorCommissionTransactions({
    companyId: group.companyId,
    aggregatorId: group.aggregatorId,
    page,
    limit: 10,
    filters,
    enabled: isOpen,
  })

  const transactions = data?.data ?? []
  const rates = useAdminTicketCommissions(isOpen ? transactions.map(payout => payout.ticketId) : [])

  if (isLoading) {
    return (
      <div className="p-4">
        <TableSkeleton columns={10} rows={Math.min(group.transactionCount || 5, 5)} />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-4">
        <Alert className="bg-red-500/10 border-red-500/30">
          <AlertCircle className="h-4 w-4 text-red-400" />
          <AlertDescription className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-red-400">
            <span>
              {error instanceof Error ? error.message : 'Failed to load transactions for this aggregator.'}
            </span>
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
      </div>
    )
  }

  const total = data?.total ?? 0

  return (
    <div>
      {rates.error && (
        <div role="alert" className="flex items-center gap-3 px-4 py-2 text-sm text-destructive">
          Could not load F2Fintech ticket percentages.
          <Button variant="outline" size="sm" onClick={() => rates.mutate()} disabled={rates.isValidating}>
            Retry
          </Button>
        </div>
      )}
      <div className="overflow-x-auto professional-table rounded-none border-0 shadow-none w-full">
        <Table className="min-w-[1120px]">
          <TableHeader>
            <TableRow>
              <TableHead>Ticket ID</TableHead>
              <TableHead>Aggregator</TableHead>
              <TableHead>Product Type</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Cashback</TableHead>
              <TableHead className="whitespace-nowrap">Admin Commission %</TableHead>
              <TableHead className="whitespace-nowrap">Net Commission</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>UTR / Date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((payout, index) => {
              const statusConfig = getStatusConfig(payout.status)
              const StatusIcon = statusConfig.icon
              const ticketRate = rates.data?.[payout.ticketId]
              const rateDiffers = payout.commissionType === 'PERCENTAGE' && ticketRate !== payout.commissionRate

              return (
                <motion.tr
                  key={payout.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.3) }}
                  className="border-border hover:bg-card/50"
                >
                  <TableCell>
                    <p className="text-foreground font-medium">F2FIN-{payout.ticketId}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-foreground font-medium">{capitalizeEachWord(payout.aggregatorName) || 'N/A'}</p>
                    {payout.aggregatorType && (
                      <span className="text-xs text-muted-foreground capitalize">
                        {payout.aggregatorType.toLowerCase().replace(/_/g, ' ')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <p className="text-foreground">{capitalizeEachWord(payout.loanType)}</p>
                  </TableCell>
                  <TableCell>
                    {formatCurrency(payout.disbursedAmount)}
                  </TableCell>
                  <TableCell>
                    {formatCurrency(payout.cashbackAmount ?? 0)}
                  </TableCell>
                  <TableCell>
                    {rates.isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="Loading ticket rate" />
                    ) : rates.error || ticketRate == null ? (
                      <span className="text-muted-foreground" aria-label="Ticket rate unavailable">&mdash;</span>
                    ) : (
                      <Badge
                        variant="outline"
                        className="gap-1.5 whitespace-nowrap border-primary/30 bg-primary/10 text-sm tabular-nums text-primary"
                        title={rateDiffers
                          ? `F2Fintech ticket: ${ticketRate}%. Payout calculated at ${payout.commissionRate}%.`
                          : 'Fixed commission on the F2Fintech ticket'}
                      >
                        {ticketRate}%
                        {rateDiffers && (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" aria-label={`Payout calculated at ${payout.commissionRate}%`} />
                        )}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {formatCurrency(payout.finalCommission)}
                  </TableCell>
                  <TableCell>
                    <Tooltip>
                      <TooltipTrigger>
                        <button
                          onClick={() => onStatusClick(payout)}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all border ${statusConfig.bgColor} ${statusConfig.color} cursor-pointer`}
                        >
                          <StatusIcon className="w-4 h-4" />
                          {payout.status}
                          <ChevronDown className="w-3 h-3" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Click To Change Status</p>
                      </TooltipContent>
                    </Tooltip>
                  </TableCell>
                  <TableCell>
                    {payout.status === 'PAID' && payout.utrNumber ? (
                      <div className="flex flex-col">
                        <p className="text-foreground font-mono text-sm">{payout.utrNumber.toUpperCase()}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(payout.paidAt || payout.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-sm">
                        {new Date(payout.createdAt).toLocaleDateString()}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onViewClick(payout)}
                        className="text-primary hover:text-foreground hover:bg-muted"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {payout.status === 'PAID' && payout.paymentProofUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(payout.paymentProofUrl, '_blank')}
                          className="text-green-400 hover:text-foreground hover:bg-muted"
                          title="View Payment Proof"
                        >
                          <FileCheck className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </motion.tr>
              )
            })}
          </TableBody>
        </Table>
      </div>
      {total > 0 && (
        <TablePagination
          page={page}
          pageSize={10}
          pageSizeOptions={[10]}
          total={total}
          itemNamePlural="transactions"
          onPageChange={onPageChange}
          className="px-4 pb-3"
        />
      )}
    </div>
  )
}

export function SuperAdminPayouts() {
  const currentYear = useMemo(() => new Date().getFullYear(), [])
  const yearOptions = useMemo(() => [currentYear, currentYear - 1, currentYear - 2], [currentYear])

  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterMonth, setFilterMonth] = useState(() => String(new Date().getMonth() + 1))
  const [filterYear, setFilterYear] = useState(() => String(new Date().getFullYear()))
  const [selectedPayout, setSelectedPayout] = useState<CommissionTransaction | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false)

  // Status update form state
  const [newStatus, setNewStatus] = useState<CommissionStatus | ''>('')
  const [utrNumber, setUtrNumber] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [paymentProofPreview, setPaymentProofPreview] = useState<string | null>(null)
  const [uploadedPaymentProofUrl, setUploadedPaymentProofUrl] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isUploadingFile, setIsUploadingFile] = useState(false)
  const [downloadingExport, setDownloadingExport] = useState<'dsa-billing' | 'summary' | null>(null)

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [openGroups, setOpenGroups] = useState<string[]>([])
  const [groupPages, setGroupPages] = useState<Record<string, number>>({})
  const tableTopRef = useRef<HTMLDivElement | null>(null)
  const { toast } = useToast()

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm)
      setPage(1)
      setGroupPages({})
      setOpenGroups([])
    }, 350)
    return () => clearTimeout(timer)
  }, [searchTerm])

  // Reset pages and collapse accordions when status, month, or year filter changes
  useEffect(() => {
    setPage(1)
    setGroupPages({})
    setOpenGroups([])
  }, [filterStatus, filterMonth, filterYear])

  const activeFilters: CommissionTransactionFilterInput = useMemo(
    () => ({
      status: filterStatus && filterStatus !== 'all' ? (filterStatus as CommissionStatus) : undefined,
      searchTerm: debouncedSearch || undefined,
      month: filterMonth !== 'all' ? Number(filterMonth) : undefined,
      year: Number(filterYear),
    }),
    [filterStatus, debouncedSearch, filterMonth, filterYear]
  )

  const exportQueryParams = useMemo(() => {
    const params = new URLSearchParams()
    params.set('year', filterYear)
    if (filterMonth !== 'all') {
      params.set('month', filterMonth)
    }
    return params.toString()
  }, [filterMonth, filterYear])

  // Fetch lightweight commission group summaries (no nested transactions)
  const {
    data: transactionsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useCommissionGroupSummaries({
    page,
    limit: pageSize,
    filters: activeFilters,
  })

  // Update commission status mutation
  const updateStatusMutation = useUpdateCommissionStatus()

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const getStatusConfig = (status: string): { color: string; icon: LucideIcon; bgColor: string } => {
    const configs: Record<string, { color: string; icon: LucideIcon; bgColor: string }> = {
      'PAID': {
        color: 'text-green-400',
        icon: CheckCircle,
        bgColor: 'bg-green-500/20 hover:bg-green-500/30 border-green-500/30'
      },
      'APPROVED': {
        color: 'text-foreground',
        icon: CheckCircle,
        bgColor: 'bg-primary/20 hover:bg-primary/30 border-primary/30'
      },
      'CALCULATED': {
        color: 'text-cyan-400',
        icon: FileCheck,
        bgColor: 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-500/30'
      },
      'REJECTED': {
        color: 'text-red-400',
        icon: XCircle,
        bgColor: 'bg-red-500/20 hover:bg-red-500/30 border-red-500/30'
      },
      'CANCELLED': {
        color: 'text-muted-foreground',
        icon: Ban,
        bgColor: 'bg-gray-500/20 hover:bg-gray-500/30 border-gray-500/30'
      },
      'DISPUTED': {
        color: 'text-yellow-400',
        icon: AlertTriangle,
        bgColor: 'bg-yellow-500/20 hover:bg-yellow-500/30 border-yellow-500/30'
      },
    }
    return configs[status] || { color: 'text-muted-foreground', icon: FileText, bgColor: 'bg-gray-500/20' }
  }

  const getAvailableStatuses = (currentStatus: string, allowAllForAdmin: boolean = true) => {
    // For admins, show all statuses except current one in lifecycle order
    if (allowAllForAdmin) {
      const allStatuses = ['CALCULATED', 'APPROVED', 'PAID', 'DISPUTED', 'REJECTED', 'CANCELLED']
      return allStatuses.filter(status => status !== currentStatus)
    }

    // Standard workflow transitions
    const transitions: Record<string, string[]> = {
      'CALCULATED': ['APPROVED', 'DISPUTED', 'REJECTED', 'CANCELLED'],
      'APPROVED': ['PAID', 'DISPUTED', 'CANCELLED'],
      'PAID': ['DISPUTED'],
      'DISPUTED': ['APPROVED', 'REJECTED', 'CANCELLED'],
      'REJECTED': ['CALCULATED'],
      'CANCELLED': [],
    }
    return transitions[currentStatus] || []
  }

  const handleStatusClick = (payout: CommissionTransaction) => {
    setSelectedPayout(payout)
    setNewStatus('')
    setUtrNumber(payout.utrNumber || '')
    setAdminNotes('')
    setPaymentProofPreview(payout.paymentProofUrl || null)
    setUploadedPaymentProofUrl(payout.paymentProofUrl || null)
    setIsStatusDialogOpen(true)
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: 'Error',
          description: 'File size exceeds 5MB limit',
          variant: 'destructive',
        })
        return
      }

      // Show preview immediately
      const reader = new FileReader()
      reader.onloadend = () => {
        setPaymentProofPreview(reader.result as string)
      }
      reader.readAsDataURL(file)

      // Upload to S3 immediately
      try {
        setIsUploadingFile(true)
        const uploadedUrl = await uploadToS3(file, 'commission-payments')
        setUploadedPaymentProofUrl(uploadedUrl)
        toast({
          title: 'Success',
          description: 'Payment proof uploaded successfully',
        })
      } catch (error) {
        console.error('Error uploading file:', error)
        setPaymentProofPreview(null)
        toast({
          title: 'Error',
          description: 'Failed to upload payment proof',
          variant: 'destructive',
        })
      } finally {
        setIsUploadingFile(false)
      }
    }
  }

  const handleRemoveFile = () => {
    setPaymentProofPreview(selectedPayout?.paymentProofUrl || null)
    setUploadedPaymentProofUrl(selectedPayout?.paymentProofUrl || null)
  }


  const handleUpdateStatus = async () => {
    if (!selectedPayout || !newStatus) {
      toast({
        title: 'Error',
        description: 'Please select a status',
        variant: 'destructive',
      })
      return
    }

    // Validate PAID status requirements
    if (newStatus === 'PAID') {
      if (!utrNumber) {
        toast({
          title: 'Error',
          description: 'UTR number is required for PAID status',
          variant: 'destructive',
        })
        return
      }
      if (!uploadedPaymentProofUrl) {
        toast({
          title: 'Error',
          description: 'Payment proof is required for PAID status',
          variant: 'destructive',
        })
        return
      }
    }

    try {
      setIsUploading(true)

      // Update commission status with the already-uploaded URL
      await updateStatusMutation.mutateAsync({
        id: selectedPayout.id,
        input: {
          status: newStatus as CommissionStatus,
          utrNumber: utrNumber || undefined,
          paymentProofUrl: uploadedPaymentProofUrl || undefined,
          adminNotes: adminNotes || undefined,
        },
      })

      setIsStatusDialogOpen(false)
      setSelectedPayout(null)
    } catch (error) {
      console.error('Error updating status:', error)
    } finally {
      setIsUploading(false)
    }
  }

  const total = transactionsData?.total || 0
  const groupedTransactions = useMemo(
    () => transactionsData?.data ?? [],
    [transactionsData?.data]
  )

  // Prune any expanded keys that no longer exist after refetch
  useEffect(() => {
    if (isLoading) return
    const validKeys = new Set(groupedTransactions.map(getGroupKey))
    setOpenGroups((prev) => prev.filter((key) => validKeys.has(key)))
  }, [isLoading, groupedTransactions])

  const handleGroupPageChange = (groupKey: string, newGroupPage: number) => {
    setGroupPages((prev) => ({ ...prev, [groupKey]: newGroupPage }))
  }

  const handleExportDownload = async (type: 'dsa-billing' | 'summary') => {
    try {
      setDownloadingExport(type)
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace('/graphql', '') || ''
      const response = await fetch(`${baseUrl}/commissions/export/${type}?${exportQueryParams}`, {
        method: 'GET',
        headers: buildHeaders(undefined, true),
      })

      if (!response.ok) {
        throw new Error(`Failed to export ${type === 'dsa-billing' ? 'DSA Billing' : 'Summary'} Excel`)
      }

      const blob = await response.blob()
      const disposition = response.headers.get('Content-Disposition') || ''
      const filenameMatch = disposition.match(/filename=([^;]+)/i)
      const fallbackName =
        type === 'dsa-billing'
          ? `DSA_Billing_${Date.now()}.xlsx`
          : `Payout_Summary_${Date.now()}.xlsx`
      const filename = filenameMatch?.[1]?.replace(/["']/g, '').trim() || fallbackName

      const blobUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(blobUrl)
    } catch (err) {
      toast({
        title: 'Export Failed',
        description: err instanceof Error ? err.message : 'Unable to download Excel file',
        variant: 'destructive',
      })
    } finally {
      setDownloadingExport(null)
    }
  }

  const handlePageChange = async (newPage: number) => {
    setPage(newPage)
    setOpenGroups([])
    tableTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const handlePageSizeChange = async (size: number) => {
    setPageSize(size)
    setPage(1)
    setOpenGroups([])
    tableTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  // Calculate metrics from server-aggregated totals
  const metrics = useMemo(() => {
    if (!transactionsData) {
      return {
        totalPayouts: 0,
        calculatedPayouts: 0,
        completedPayouts: 0,
        totalAmount: 0
      }
    }

    return {
      totalPayouts: transactionsData.totalTransactions ?? 0,
      calculatedPayouts: transactionsData.calculatedCount ?? 0,
      completedPayouts: transactionsData.completedCount ?? 0,
      totalAmount: transactionsData.totalAmount ?? 0,
    }
  }, [transactionsData])

  const MetricCard = ({
    title,
    value,
    icon: Icon,
    color,
    subtitle,
  }: {
    title: string
    value: string | number
    icon: LucideIcon
    color: string
    subtitle?: string
  }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className={`professional-card hover-lift ${color} h-full`}>
        <CardContent className="p-4 sm:p-6 h-full flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">{title}</p>
              <p className="text-xl sm:text-2xl font-bold text-foreground mt-1 sm:mt-2 line-clamp-1">{value}</p>
              {subtitle && (<p className="text-xs sm:text-sm text-muted-foreground mt-1">{subtitle}</p>
              )}
            </div>
            <div className={`w-8 h-8 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center ${color} shrink-0`}>
              <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
      >
        <div className="w-full md:w-auto">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Commission Payouts</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">Manage commission payouts to aggregators</p>
        </div>
      </motion.div>

      {/* Metrics Cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <CardSkeleton headerLines={1} bodyHeight={20} />
          <CardSkeleton headerLines={1} bodyHeight={20} />
          <CardSkeleton headerLines={1} bodyHeight={20} />
          <CardSkeleton headerLines={1} bodyHeight={20} />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <MetricCard
            title="Total Payouts"
            value={metrics.totalPayouts}
            icon={FileText}
            color="metric-card-primary"
            subtitle=""
          />
          <MetricCard
            title="Total Amount"
            value={formatCurrency(metrics.totalAmount)}
            icon={IndianRupee}
            color="metric-card-primary"
            subtitle=""
          />
          <MetricCard
            title="Auto-calculated Payouts"
            value={metrics.calculatedPayouts}
            icon={Clock}
            color="metric-card-accent"
            subtitle=""
          />
          <MetricCard
            title="Completed Payouts"
            value={metrics.completedPayouts}
            icon={FileCheck}
            color="metric-card-success"
            subtitle=""
          />
        </div>
      )}

      {/* Payouts Table */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <Card className="bg-card border-border">
          <CardHeader className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-foreground">All Commission Transactions</CardTitle>
                <CardDescription className="text-muted-foreground mt-1">
                  Track and manage commission transactions
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  onClick={() => handleExportDownload('dsa-billing')}
                  disabled={downloadingExport !== null}
                  variant="outline"
                  size="sm"
                  className="h-9 px-3.5 bg-background border-border text-foreground hover:bg-muted whitespace-nowrap"
                >
                  {downloadingExport === 'dsa-billing' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4 mr-2" />
                  )}
                  DSA Billing Excel
                </Button>
                <Button
                  onClick={() => handleExportDownload('summary')}
                  disabled={downloadingExport !== null}
                  variant="outline"
                  size="sm"
                  className="h-9 px-3.5 bg-background border-border text-foreground hover:bg-muted whitespace-nowrap"
                >
                  {downloadingExport === 'summary' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <FileCheck className="w-4 h-4 mr-2" />
                  )}
                  Summary Excel
                </Button>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 rounded-xl border border-border/60 bg-muted/20 p-3">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search by ticket ID or aggregator..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-9 pl-9 bg-background border-border text-foreground w-full"
                />
              </div>
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 shrink-0">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="h-9 w-full sm:w-40 bg-background border-border text-foreground">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-popover-foreground">
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="CALCULATED">CALCULATED</SelectItem>
                    <SelectItem value="APPROVED">APPROVED</SelectItem>
                    <SelectItem value="PAID">PAID</SelectItem>
                    <SelectItem value="DISPUTED">DISPUTED</SelectItem>
                    <SelectItem value="REJECTED">REJECTED</SelectItem>
                    <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterMonth} onValueChange={setFilterMonth}>
                  <SelectTrigger className="h-9 w-full sm:w-40 bg-background border-border text-foreground">
                    <SelectValue placeholder="All months" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-popover-foreground">
                    {MONTH_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterYear} onValueChange={setFilterYear}>
                  <SelectTrigger className="col-span-2 sm:col-span-1 h-9 w-full sm:w-28 bg-background border-border text-foreground">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-popover-foreground">
                    {yearOptions.map((yr) => (
                      <SelectItem key={yr} value={String(yr)}>
                        {yr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div ref={tableTopRef} />
            <div className="pb-4 w-full">
              {isLoading ? (
                <div className="overflow-hidden professional-table p-4">
                  <TableSkeleton columns={8} rows={pageSize} />
                </div>
              ) : isError ? (
                <Alert className="bg-red-500/10 border-red-500/30">
                  <AlertCircle className="h-4 w-4 text-red-400" />
                  <AlertDescription className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-red-400">
                    <span>
                      {error instanceof Error ? error.message : 'Failed to load commission transactions.'}
                    </span>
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
              ) : groupedTransactions.length === 0 ? (
                <div className="professional-table py-12 text-center">
                  <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-foreground font-medium">No commission transactions found</p>
                  <p className="text-muted-foreground text-sm mt-1">
                    {debouncedSearch || (filterStatus && filterStatus !== 'all')
                      ? 'Try adjusting your search or status filter.'
                      : 'Commission transactions will appear here once calculated.'}
                  </p>
                </div>
              ) : (
                <Accordion
                  type="multiple"
                  value={openGroups}
                  onValueChange={setOpenGroups}
                  className="space-y-3"
                >
                  {groupedTransactions.map((group) => {
                    const groupKey = getGroupKey(group)
                    const activeStatuses = STATUS_BREAKDOWN_CONFIG.filter(
                      ({ key }) => (group.statusBreakdown?.[key] ?? 0) > 0
                    )

                    return (
                      <AccordionItem
                        key={groupKey}
                        value={groupKey}
                        className="rounded-xl border border-border bg-card overflow-hidden"
                      >
                        <AccordionTrigger className="px-4 py-3.5 hover:no-underline hover:bg-muted/40 transition-colors gap-4">
                          <div className="flex flex-1 flex-col lg:flex-row lg:items-center justify-between gap-3 text-left pr-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-foreground font-semibold text-sm sm:text-base">
                                  {capitalizeEachWord(group.aggregatorName) || 'N/A'}
                                </span>
                                <Badge variant="outline" className="border-border text-muted-foreground text-xs font-normal">
                                  Company ID: {group.companyId}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {group.transactionCount} {group.transactionCount === 1 ? 'case' : 'cases'}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                              <div className="flex flex-col sm:items-end">
                                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                                  Disbursed
                                </span>
                                <span className="text-sm font-semibold text-foreground tabular-nums">
                                  {formatCurrency(group.totalDisbursedAmount)}
                                </span>
                              </div>

                              <div className="flex flex-col sm:items-end">
                                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                                  Commission
                                </span>
                                <span className="text-sm font-semibold text-foreground tabular-nums">
                                  {formatCurrency(group.totalFinalCommission)}
                                </span>
                              </div>

                              {activeStatuses.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {activeStatuses.map(({ key, status, label }) => {
                                    const statusConfig = getStatusConfig(status)
                                    const count = group.statusBreakdown[key]
                                    return (
                                      <Badge
                                        key={status}
                                        className={`border text-xs font-medium px-2.5 py-0.5 ${statusConfig.bgColor} ${statusConfig.color}`}
                                      >
                                        {label}: {count}
                                      </Badge>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        </AccordionTrigger>

                        <AccordionContent className="pb-0 border-t border-border">
                          <AggregatorTransactionsPanel
                            group={group}
                            isOpen={openGroups.includes(groupKey)}
                            page={groupPages[groupKey] ?? 1}
                            filters={activeFilters}
                            onPageChange={(newGroupPage) => handleGroupPageChange(groupKey, newGroupPage)}
                            formatCurrency={formatCurrency}
                            getStatusConfig={getStatusConfig}
                            onStatusClick={handleStatusClick}
                            onViewClick={(payout) => {
                              setSelectedPayout(payout)
                              setIsViewDialogOpen(true)
                            }}
                          />
                        </AccordionContent>
                      </AccordionItem>
                    )
                  })}
                </Accordion>
              )}
            </div>

            <TablePagination
              page={page}
              pageSize={pageSize}
              total={total}
              pageSizeLabel="Aggregators per page"
              itemNamePlural="aggregators"
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              className="mt-4"
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* View Payout Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={(val) => {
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
                Commission Transaction Details
              </DialogTitle>
              <DialogDescription className="text-muted-foreground text-sm">
                Complete information about this commission payout
              </DialogDescription>
            </div>
            <button
              className="p-2 rounded hover:bg-muted transition absolute right-6 top-6"
              aria-label="Close"
              onClick={() => setIsViewDialogOpen(false)}
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </DialogHeader>

          {selectedPayout && (
            <div className="space-y-6 pt-4">

              {/* Status and ID Section */}
              <div className="flex gap-3 justify-between items-start">
                <div className="flex flex-wrap gap-2">
                  <Badge
                    className={`${getStatusConfig(selectedPayout.status).bgColor} ${getStatusConfig(selectedPayout.status).color} border px-4 py-1.5 text-sm font-semibold`}
                  >
                    {selectedPayout.status}
                  </Badge>
                  <Badge className="bg-primary/20 text-primary border border-primary/30 px-4 py-1.5 text-sm font-semibold">
                    F2FIN-{selectedPayout.ticketId}
                  </Badge>
                </div>
              </div>

              {/* Transaction Information Card */}
              <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                <h3 className="text-lg font-semibold mb-4 text-primary flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Transaction Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded-lg mt-1">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Aggregator Name</p>
                      <p className="text-foreground font-semibold">{capitalizeEachWord(selectedPayout.aggregatorName) || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-blue-500/10 p-2 rounded-lg mt-1">
                      <FileText className="w-4 h-4 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Product Type</p>
                      <p className="text-foreground font-semibold">{capitalizeEachWord(selectedPayout.loanType)}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-purple-500/10 p-2 rounded-lg mt-1">
                      <TrendingUp className="w-4 h-4 text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Aggregator Rank</p>
                      <p className="text-foreground font-semibold">{selectedPayout.aggregatorRank || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-green-500/10 p-2 rounded-lg mt-1">
                      <IndianRupee className="w-4 h-4 text-green-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Provider</p>
                      <p className="text-foreground font-semibold">{selectedPayout.provider || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="bg-orange-500/10 p-2 rounded-lg mt-1">
                      <FileCheck className="w-4 h-4 text-orange-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1">Commission Type</p>
                      <p className="text-foreground font-semibold">{selectedPayout.commissionType}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Financial Details Card */}
              <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                <h3 className="text-lg font-semibold mb-4 text-green-400 flex items-center gap-2">
                  <IndianRupee className="w-5 h-5" />
                  Financial Breakdown
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-muted/50 rounded-lg p-4 border border-border">
                    <p className="text-xs text-muted-foreground mb-2">Disbursed Amount</p>
                    <p className="text-xl font-bold text-primary">{formatCurrency(selectedPayout.disbursedAmount)}</p>
                  </div>

                  <div className="bg-background/50 rounded-lg p-4 border border-border/50">
                    <p className="text-xs text-muted-foreground mb-2">Cashback Amount</p>
                    <p className="text-xl font-bold text-cyan-400">{formatCurrency(selectedPayout.cashbackAmount)}</p>
                  </div>

                  <div className="bg-background/50 rounded-lg p-4 border border-border/50">
                    <p className="text-xs text-muted-foreground mb-2">Gross Commission</p>
                    <p className="text-xl font-bold text-purple-400">{formatCurrency(selectedPayout.grossCommission)}</p>
                  </div>

                  <div className="bg-background/50 rounded-lg p-4 border border-border/50 md:col-span-2">
                    <p className="text-xs text-muted-foreground mb-2">Net Commission Amount</p>
                    <p className="text-2xl font-bold text-green-400">{formatCurrency(selectedPayout.finalCommission)}</p>
                  </div>

                  <div className="bg-background/50 rounded-lg p-4 border border-border/50">
                    <p className="text-xs text-muted-foreground mb-2">Rate Used for Payout</p>
                    <p className="text-xl font-bold text-yellow-400">
                      {selectedPayout.commissionType === 'PERCENTAGE'
                        ? `${selectedPayout.commissionRate}%`
                        : formatCurrency(selectedPayout.commissionRate)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment Details Card (if paid) */}
              {(selectedPayout.utrNumber || selectedPayout.paymentProofUrl || selectedPayout.paidBy || selectedPayout.paidAt) && (
                <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                  <h3 className="text-lg font-semibold mb-4 text-emerald-400 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    Payment Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {selectedPayout.utrNumber && (
                      <div className="flex items-start gap-3">
                        <div className="bg-emerald-500/10 p-2 rounded-lg mt-1">
                          <FileCheck className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground mb-1">UTR Number</p>
                          <p className="text-foreground font-semibold font-mono">{selectedPayout.utrNumber.toUpperCase()}</p>
                        </div>
                      </div>
                    )}

                    {selectedPayout.paidAt && (
                      <div className="flex items-start gap-3">
                        <div className="bg-blue-500/10 p-2 rounded-lg mt-1">
                          <Calendar className="w-4 h-4 text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground mb-1">Paid On</p>
                          <p className="text-foreground font-semibold">
                            {new Date(selectedPayout.paidAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                      </div>
                    )}

                    {selectedPayout.paidBy && (
                      <div className="flex items-start gap-3">
                        <div className="bg-purple-500/10 p-2 rounded-lg mt-1">
                          <User className="w-4 h-4 text-purple-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground mb-1">Paid By</p>
                          <p className="text-foreground font-semibold">{selectedPayout.paidBy}</p>
                        </div>
                      </div>
                    )}

                    {selectedPayout.paymentProofUrl && (
                      <div className="flex items-start gap-3">
                        <div className="bg-cyan-500/10 p-2 rounded-lg mt-1">
                          <ImageIcon className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground mb-1">Payment Proof</p>
                          <a
                            href={selectedPayout.paymentProofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline font-semibold inline-flex items-center gap-1"
                          >
                            View Document
                            <Eye className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Timeline Card */}
              <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                <h3 className="text-lg font-semibold mb-4 text-cyan-400 flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Activity Timeline
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3 bg-muted/50 p-4 rounded-lg border border-border">
                    <Calendar className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Calculated At</p>
                      <p className="text-foreground font-semibold text-sm">
                        {selectedPayout.calculatedAt
                          ? new Date(selectedPayout.calculatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
                          : 'N/A'}
                      </p>
                    </div>
                  </div>

                  {selectedPayout.approvedAt && (
                    <div className="flex items-center gap-3 bg-background/50 p-4 rounded-lg border border-border/30">
                      <CheckCircle className="w-5 h-5 text-green-400" />
                      <div>
                        <p className="text-xs text-muted-foreground">Approved At</p>
                        <p className="text-foreground font-semibold text-sm">
                          {new Date(selectedPayout.approvedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 bg-background/50 p-4 rounded-lg border border-border/30">
                    <Clock className="w-5 h-5 text-orange-400" />
                    <div>
                      <p className="text-xs text-muted-foreground">Created At</p>
                      <p className="text-foreground font-semibold text-sm">
                        {new Date(selectedPayout.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Remarks/Notes Section */}
              {(selectedPayout.remarks || selectedPayout.adminNotes) && (
                <div className="bg-card/50 rounded-lg p-6 border border-border backdrop-blur-sm">
                  <h3 className="text-lg font-semibold mb-4 text-amber-400 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Notes & Remarks
                  </h3>
                  <div className="space-y-4">
                    {selectedPayout.remarks && (
                      <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                        <p className="text-xs text-muted-foreground mb-2">System Remarks</p>
                        <p className="text-foreground text-sm">{selectedPayout.remarks}</p>
                      </div>
                    )}
                    {selectedPayout.adminNotes && (
                      <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                        <p className="text-xs text-muted-foreground mb-2">Admin Notes</p>
                        <p className="text-foreground text-sm">{selectedPayout.adminNotes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <DialogContent className="bg-background border-border text-foreground max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Update Commission Status</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Change the status and add payment details
            </DialogDescription>
          </DialogHeader>
          {selectedPayout && (
            <div className="space-y-3">
              <div className="bg-background p-3 rounded-lg">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-muted-foreground">Ticket ID</p>
                    <p className="text-foreground font-semibold text-sm">F2FIN-{selectedPayout.ticketId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Current Status</p>
                    <Badge className={`${getStatusConfig(selectedPayout.status).bgColor} ${getStatusConfig(selectedPayout.status).color} text-xs`}>
                      {selectedPayout.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Commission</p>
                    <p className="text-foreground font-semibold text-sm">{formatCurrency(selectedPayout.finalCommission)}</p>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-foreground text-sm">New Status *</Label>
                <Select value={newStatus} onValueChange={(value) => setNewStatus(value as CommissionStatus)}>
                  <SelectTrigger className="bg-background border-border text-foreground mt-1 h-9">
                    <SelectValue placeholder="Select new status" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-popover-foreground">
                    {getAvailableStatuses(selectedPayout.status).map((status) => {
                      const config = getStatusConfig(status)
                      const Icon = config.icon
                      return (
                        <SelectItem
                          key={status}
                          value={status}
                          className="hover:bg-accent hover:text-accent-foreground cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Icon className={`w-4 h-4 ${config.color}`} />
                            <span>{status}</span>
                          </div>
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>

              {/* UTR Number */}
              <div>
                <Label className="text-foreground text-sm">
                  UTR Number {newStatus === 'PAID' && <span className="text-red-400">*</span>}
                </Label>
                <Input
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                  placeholder="Enter UTR number"
                  className="bg-background border-border text-foreground mt-1 h-9 text-sm uppercase"
                />
              </div>

              <div>
                <Label className="text-foreground text-sm">
                  Payment Proof {newStatus === 'PAID' && !uploadedPaymentProofUrl && <span className="text-red-400">*</span>}
                </Label>
                <div className="mt-1">
                  {isUploadingFile ? (
                    <div className="border-2 border-dashed border-primary rounded-lg p-4 text-center bg-primary/5">
                      <Loader2 className="w-6 h-6 mx-auto mb-1 text-primary animate-spin" />
                      <p className="text-foreground text-xs">Uploading payment proof...</p>
                      <p className="text-xs text-muted-foreground">Please wait</p>
                    </div>
                  ) : !paymentProofPreview ? (
                    <label className="block">
                      <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-orange-400 hover:bg-muted/50 transition-all cursor-pointer">
                        <Upload className="w-6 h-6 mx-auto mb-1 text-muted-foreground" />
                        <p className="text-foreground text-xs">Click to upload payment proof</p>
                        <p className="text-xs text-muted-foreground">PDF, JPG, PNG (Max 5MB)</p>
                      </div>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <div className="relative border-2 border-border rounded-lg p-2 bg-background/50">
                      {paymentProofPreview.startsWith('data:image') || (paymentProofPreview.startsWith('http') && (paymentProofPreview.includes('.jpg') || paymentProofPreview.includes('.jpeg') || paymentProofPreview.includes('.png') || paymentProofPreview.includes('.gif') || paymentProofPreview.includes('.webp'))) ? (
                        <img
                          src={paymentProofPreview}
                          alt="Payment proof preview"
                          className="w-full h-24 object-contain rounded"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-24">
                          <div className="text-center">
                            <FileText className="w-10 h-10 mx-auto mb-1 text-primary" />
                            <p className="text-xs text-foreground">
                              {uploadedPaymentProofUrl && uploadedPaymentProofUrl !== selectedPayout?.paymentProofUrl ? 'Uploaded payment proof' : 'Existing payment proof'}
                            </p>
                            {uploadedPaymentProofUrl && (
                              <a
                                href={uploadedPaymentProofUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline text-xs"
                              >
                                View Document
                              </a>
                            )}
                          </div>
                        </div>
                      )}
                      <button
                        onClick={handleRemoveFile}
                        className="absolute top-1 right-1 p-1.5 bg-red-500 hover:bg-red-600 rounded-full text-white shadow-md transition-colors"
                        title="Remove and upload another"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <label className="block mt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full h-7 text-xs"
                          onClick={(e) => {
                            e.preventDefault()
                            document.getElementById('file-upload-change')?.click()
                          }}
                        >
                          <Upload className="w-3 h-3 mr-1" />
                          Change File
                        </Button>
                        <input
                          id="file-upload-change"
                          type="file"
                          accept="image/*,.pdf"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <Label className="text-foreground text-sm">Admin Notes</Label>
                <Textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add notes about this status change..."
                  className="bg-background border-border text-foreground mt-1 text-sm"
                  rows={2}
                />
              </div>

              {newStatus === 'PAID' && (
                <div className="bg-primary/10 border border-primary p-2 rounded-lg flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">Payment Status Requirements</p>
                    <p className="text-xs text-muted-foreground">
                      UTR number and payment proof are mandatory when marking as PAID
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-3 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsStatusDialogOpen(false)}
                  disabled={isUploading || isUploadingFile}
                  className="border-border text-foreground hover:bg-muted h-8"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground h-8"
                  onClick={handleUpdateStatus}
                  disabled={!newStatus || isUploading || isUploadingFile}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Update Status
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
