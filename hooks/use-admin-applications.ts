import useSWR from 'swr'
import { apiFetch } from '@/lib/http-client'

export type ApplicationFilters = {
  source: string
  companyId: string
  appliedBy: string
  loanType: string
  loanStatus: string
  fileStatus: string
  leadType: string
  pickup: string
  search: string
  startDate: string
  endDate: string
}

export type AdminApplication = {
  applicationId: number
  applicationNumber: number | null
  applicationDate: string | null
  customerName: string | null
  customerEmail: string | null
  customerContact: string | null
  customerLocation: string | null
  customerState: string | null
  customerDesignation: string | null
  applicationAmount: string | null
  applicationProvider: string | null
  applicationTenure: number | null
  loanType: string | null
  loanCategory: string | null
  loanStatus: string | null
  fileStatus: string | null
  ticketId: number | null
  leadType: string | null
  companyId: number | null
  companyName: string | null
  appliedBy: number | null
  appliedByName: string | null
  directFreelancer?: boolean
  isPicked: number
  source: string | null
}

type NamedOption = { id: number; name: string | null }
type Options = {
  companies: (NamedOption & { submitted: number; directFreelancer?: boolean })[]
  users: NamedOption[]
  sources: string[]
  loanTypes: string[]
  loanStatuses: string[]
  fileStatuses: string[]
  leadTypes: string[]
}
type ApplicationPage = { results: AdminApplication[]; count: number; pages: number; page: number }

const endpoint = '/lendgrid/applications'
// The super-admin view has its own explicit scope, independent of the sales workspace.
const read = <T,>(path: string) => apiFetch<T>(path, { skipCompanyId: true })

const refreshPolicy = {
  shouldRetryOnError: false,
  revalidateOnFocus: true,
  refreshInterval: 60000,
}

export function useAdminApplicationOptions(enabled: boolean) {
  return useSWR<Options>(enabled ? endpoint + '/options' : null, read<Options>, refreshPolicy)
}

export function useAdminApplications(filters: ApplicationFilters, page: number, limit: number, enabled: boolean) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  for (const [key, value] of Object.entries(filters)) {
    if (key === 'appliedBy' && value.startsWith('partner:')) {
      params.set('appliedByPartnerId', value.slice('partner:'.length))
    } else if (value.trim()) {
      params.set(key, value.trim())
    }
  }
  return useSWR<ApplicationPage>(enabled ? endpoint + '?' + params.toString() : null, read<ApplicationPage>, refreshPolicy)
}

type EventItem = { id: number; createdAt: string }
type StaffEvent = EventItem & { author: string | null; userId: number }
type Money = string | number | null

export type AdminTicket = AdminApplication & {
  ticketId: number
  createdAt: string
  updatedAt: string
  dueDate: string | null
  assigneeId: number
  assignee: string | null
  manager: string | null
  isForwarded: number
  forwardedTo: string | null
  forwardedBy: string | null
  originalEstimate: string | null
  caseType: string | null
  coName: string | null
  coContact: string | null
  coEmail: string | null
  coMother: string | null
  coRelation: string | null
  coEmployment: string | null
  approvedAt: string | null
  approvedAmount: Money
  disbursedAt: string | null
  disbursedAmount: Money
  grossAmount: Money
  netAmount: Money
  abndAt: string | null
  abndAmount: Money
  cashbackAmount: Money
  commission: Money
  voiceUrl: string | null
  documents: (EventItem & { type: string; url: string; applicationId: number | null })[]
  comments: (StaffEvent & { comment: string; attachment: string | null; updatedAt: string })[]
  voiceNotes: (StaffEvent & { url: string })[]
  workLog: (StaffEvent & { timeSpent: string; description: string })[]
  history: (EventItem & { action: string })[]
  tracking: (EventItem & { status: string })[]
}

type TicketCommissions = Record<number, number | null>

export function useAdminTicketCommissions(ticketIds: number[]) {
  const ids = [...new Set(ticketIds)].sort((a, b) => a - b).join(',')
  return useSWR<TicketCommissions>(
    ids ? endpoint + '/ticket-commissions?ids=' + ids : null,
    read<TicketCommissions>,
    refreshPolicy,
  )
}

export function useAdminTicket(id: number | null) {
  return useSWR<AdminTicket>(id ? endpoint + '/tickets/' + id : null, read<AdminTicket>, refreshPolicy)
}
