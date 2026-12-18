import { gqlFetch } from './http-client'
import {
  PaginatedCommissionRules,
  PaginatedCommissionTransactions,
  PaginatedGroupedCommissionTransactions,
  PaginatedCommissionGroupSummaries,
  PaginatedAggregatorCommissionTransactions,
  CommissionRuleResponse,
  CommissionTransactionResponse,
  CreateCommissionRuleInput,
  UpdateCommissionRuleInput,
  CalculateCommissionInput,
  UpdateCommissionStatusInput,
  CommissionRuleFilterInput,
  CommissionTransactionFilterInput,
} from './api-types'

export const commissionsApi = {
  // ========== Commission Rules ==========

  /**
   * Get paginated list of commission rules
   */
  getRules: (params?: {
    page?: number
    limit?: number
    filters?: CommissionRuleFilterInput
  }) =>
    gqlFetch<{ getCommissionRules: PaginatedCommissionRules }>({
      query: `
        query GetCommissionRules($page: Int, $limit: Int, $filters: CommissionRuleFilterInput) {
          getCommissionRules(page: $page, limit: $limit, filters: $filters) {
            success
            message
            data {
              id
              ruleName
              commissionType
              commissionRate
              productType
              minAmount
              maxAmount
              applicableFor
              aggregatorType
              status
              priority
              description
              effectiveFrom
              effectiveTo
              createdAt
              updatedAt
              createdBy
              updatedBy
              lenderCommissions {
                lenderName
                securedRate
                unsecuredRate
              }
            }
            total
            page
            limit
            pages
          }
        }
      `,
      variables: {
        page: params?.page,
        limit: params?.limit,
        filters: params?.filters,
      },
    }).then(res => res.getCommissionRules),

  /**
   * Get single commission rule by ID
   */
  getRule: (id: string) =>
    gqlFetch<{ getCommissionRule: CommissionRuleResponse }>({
      query: `
        query GetCommissionRule($id: ID!) {
          getCommissionRule(id: $id) {
            success
            message
            data {
              id
              ruleName
              commissionType
              commissionRate
              productType
              minAmount
              maxAmount
              applicableFor
              aggregatorType
              status
              priority
              description
              effectiveFrom
              effectiveTo
              createdAt
              updatedAt
              createdBy
              updatedBy
              lenderCommissions {
                lenderName
                securedRate
                unsecuredRate
              }
            }
          }
        }
      `,
      variables: { id },
    }).then(res => res.getCommissionRule),

  /**
   * Get currently logged in aggregator's assigned active commission rule
   */
  myCommissionRule: () =>
    gqlFetch<{ myCommissionRule: CommissionRuleResponse }>({
      query: `
        query MyCommissionRule {
          myCommissionRule {
            success
            message
            data {
              id
              ruleName
              commissionType
              commissionRate
              productType
              minAmount
              maxAmount
              applicableFor
              aggregatorType
              status
              priority
              description
              effectiveFrom
              effectiveTo
              createdAt
              updatedAt
              createdBy
              updatedBy
              lenderCommissions {
                lenderName
                securedRate
                unsecuredRate
              }
            }
          }
        }
      `,
    }).then(res => res.myCommissionRule),


  /**
   * Create new commission rule
   */
  createRule: (input: CreateCommissionRuleInput) =>
    gqlFetch<{ createCommissionRule: CommissionRuleResponse }>({
      query: `
        mutation CreateCommissionRule($input: CreateCommissionRuleInput!) {
          createCommissionRule(input: $input) {
            success
            message
            data {
              id
              ruleName
              commissionType
              commissionRate
              minAmount
              maxAmount
              applicableFor
              aggregatorType
              status
              priority
              description
              createdAt
              updatedAt
              lenderCommissions {
                lenderName
                securedRate
                unsecuredRate
              }
            }
          }
        }
      `,
      variables: { input },
    }).then(res => res.createCommissionRule),

  /**
   * Update commission rule
   */
  updateRule: (id: string, input: UpdateCommissionRuleInput) =>
    gqlFetch<{ updateCommissionRule: CommissionRuleResponse }>({
      query: `
        mutation UpdateCommissionRule($id: ID!, $input: UpdateCommissionRuleInput!) {
          updateCommissionRule(id: $id, input: $input) {
            success
            message
            data {
              id
              ruleName
              commissionType
              commissionRate
              minAmount
              maxAmount
              applicableFor
              aggregatorType
              status
              priority
              description
              updatedAt
              lenderCommissions {
                lenderName
                securedRate
                unsecuredRate
              }
            }
          }
        }
      `,
      variables: { id, input },
    }).then(res => res.updateCommissionRule),

  /**
   * Archive commission rule
   */
  deleteRule: (id: string) =>
    gqlFetch<{ deleteCommissionRule: CommissionRuleResponse }>({
      query: `
        mutation DeleteCommissionRule($id: ID!) {
          deleteCommissionRule(id: $id) {
            success
            message
            data {
              id
              status
            }
          }
        }
      `,
      variables: { id },
    }).then(res => res.deleteCommissionRule),

  // ========== Commission Transactions ==========

  /**
   * Get paginated list of commission transactions
   */
  getTransactions: (params?: {
    page?: number
    limit?: number
    filters?: CommissionTransactionFilterInput
  }) =>
    gqlFetch<{ getCommissionTransactions: PaginatedCommissionTransactions }>({
      query: `
      query GetCommissionTransactions($page: Int, $limit: Int, $filters: CommissionTransactionFilterInput) {
        getCommissionTransactions(page: $page, limit: $limit, filters: $filters) {
          success
          message
          data {
            id
            ticketId
            aggregatorId
            aggregatorName
            companyId
            disbursedAmount
            disbursedDate
            cashbackAmount
            grossCommission
            commissionAfterCashback
            commissionType
            commissionRate
            commissionRateSource
            tdsRate
            tdsAmount
            finalCommission
            caseType
            loanType
            loanCategory
            aggregatorType
            status
            aggregatorRank
            provider
            calculatedAt
            approvedAt
            paidAt
            utrNumber
            paymentProofUrl
            adminNotes
            remarks
            createdAt
            updatedAt
            approvedBy
            paidBy
          }
          total
          calculatedCount
          completedCount
          totalAmount
          page
          limit
          pages
        }
      }
    `,
      variables: {
        page: params?.page,
        limit: params?.limit,
        filters: params?.filters,
      },
    }).then(res => res.getCommissionTransactions),

  /**
   * Get paginated list of commission transactions grouped by aggregator
   */
  getGroupedTransactions: (params?: {
    page?: number
    limit?: number
    filters?: CommissionTransactionFilterInput
  }) =>
    gqlFetch<{ getGroupedCommissionTransactions: PaginatedGroupedCommissionTransactions }>({
      query: `
      query GetGroupedCommissionTransactions($page: Int, $limit: Int, $filters: CommissionTransactionFilterInput) {
        getGroupedCommissionTransactions(page: $page, limit: $limit, filters: $filters) {
          success
          message
          data {
            companyId
            aggregatorId
            aggregatorName
            totalDisbursedAmount
            totalFinalCommission
            transactionCount
            latestCalculatedAt
            statusBreakdown {
              calculated
              approved
              paid
              disputed
              rejected
              cancelled
            }
            transactions {
              id
              ticketId
              aggregatorId
              aggregatorName
              companyId
              disbursedAmount
              disbursedDate
              cashbackAmount
              grossCommission
              commissionAfterCashback
              commissionType
              commissionRate
              commissionRateSource
              tdsRate
              tdsAmount
              finalCommission
              caseType
              loanType
              loanCategory
              aggregatorType
              status
              aggregatorRank
              provider
              calculatedAt
              approvedAt
              paidAt
              utrNumber
              paymentProofUrl
              adminNotes
              remarks
              createdAt
              updatedAt
              approvedBy
              paidBy
            }
          }
          total
          totalTransactions
          calculatedCount
          completedCount
          totalAmount
          page
          limit
          pages
        }
      }
    `,
      variables: {
        page: params?.page,
        limit: params?.limit,
        filters: params?.filters,
      },
    }).then(res => res.getGroupedCommissionTransactions),

  /**
   * Get lightweight paginated commission group summaries (no nested transactions)
   */
  getGroupSummaries: (params?: {
    page?: number
    limit?: number
    filters?: CommissionTransactionFilterInput
  }) =>
    gqlFetch<{ getCommissionGroupSummaries: PaginatedCommissionGroupSummaries }>({
      query: `
      query GetCommissionGroupSummaries($page: Int, $limit: Int, $filters: CommissionTransactionFilterInput) {
        getCommissionGroupSummaries(page: $page, limit: $limit, filters: $filters) {
          success
          message
          data {
            companyId
            aggregatorId
            aggregatorName
            totalDisbursedAmount
            totalFinalCommission
            transactionCount
            latestCalculatedAt
            statusBreakdown {
              calculated
              approved
              paid
              disputed
              rejected
              cancelled
            }
          }
          total
          totalTransactions
          calculatedCount
          completedCount
          totalAmount
          page
          limit
          pages
        }
      }
    `,
      variables: {
        page: params?.page,
        limit: params?.limit,
        filters: params?.filters,
      },
    }).then(res => res.getCommissionGroupSummaries),

  /**
   * Get paginated commission transactions for a single aggregator group
   */
  getTransactionsByAggregator: (params: {
    companyId: number
    aggregatorId: string
    page?: number
    limit?: number
    filters?: CommissionTransactionFilterInput
  }) =>
    gqlFetch<{ getCommissionTransactionsByAggregator: PaginatedAggregatorCommissionTransactions }>({
      query: `
      query GetCommissionTransactionsByAggregator(
        $companyId: Int!
        $aggregatorId: String!
        $page: Int
        $limit: Int
        $filters: CommissionTransactionFilterInput
      ) {
        getCommissionTransactionsByAggregator(
          companyId: $companyId
          aggregatorId: $aggregatorId
          page: $page
          limit: $limit
          filters: $filters
        ) {
          success
          message
          data {
            id
            ticketId
            aggregatorId
            aggregatorName
            companyId
            disbursedAmount
            disbursedDate
            cashbackAmount
            grossCommission
            commissionAfterCashback
            commissionType
            commissionRate
            commissionRateSource
            tdsRate
            tdsAmount
            finalCommission
            caseType
            loanType
            loanCategory
            aggregatorType
            status
            aggregatorRank
            provider
            calculatedAt
            approvedAt
            paidAt
            utrNumber
            paymentProofUrl
            adminNotes
            remarks
            createdAt
            updatedAt
            approvedBy
            paidBy
          }
          total
          page
          limit
          pages
        }
      }
    `,
      variables: {
        companyId: params.companyId,
        aggregatorId: params.aggregatorId,
        page: params.page,
        limit: params.limit,
        filters: params.filters,
      },
    }).then(res => res.getCommissionTransactionsByAggregator),

  /**
   * Calculate commission for an application
   */
  calculateCommission: (input: CalculateCommissionInput) =>
    gqlFetch<{ calculateCommission: CommissionTransactionResponse }>({
      query: `
        mutation CalculateCommission($input: CalculateCommissionInput!) {
          calculateCommission(input: $input) {
            success
            message
            data {
              id
              ticketId
              aggregatorId
              companyId
              disbursedAmount
              disbursedDate
              cashbackAmount
              grossCommission
              commissionAfterCashback
              commissionType
              commissionRate
              commissionRateSource
              tdsRate
              tdsAmount
              finalCommission
              caseType
              loanType
              loanCategory
              aggregatorType
              status
              aggregatorRank
              provider
              calculatedAt
              createdAt
            }
          }
        }
      `,
      variables: { input },
    }).then(res => res.calculateCommission),

  /**
   * Update commission transaction status
   */
  updateTransactionStatus: (id: string, input: UpdateCommissionStatusInput) =>
    gqlFetch<{ updateCommissionStatus: CommissionTransactionResponse }>({
      query: `
      mutation UpdateCommissionStatus($id: ID!, $input: UpdateCommissionStatusInput!) {
        updateCommissionStatus(id: $id, input: $input) {
          success
          message
          data {
            id
            ticketId
            status
            utrNumber
            paymentProofUrl
            adminNotes
            remarks
            grossCommission
            commissionAfterCashback
            finalCommission
            disbursedAmount
            cashbackAmount
            approvedAt
            paidAt
            updatedAt
          }
        }
      }
    `,
      variables: { id, input },
    }).then(res => res.updateCommissionStatus),

  /**
   * Get commission trends by month for a given year
   */
  getCommissionTrendsByMonth: (year: number, aggregatorId?: string) =>
    gqlFetch<{
      getCommissionTrendsByMonth: Array<{
        month: string
        earned: number
        paid: number
        pending: number
      }>
    }>({
      query: `
        query GetCommissionTrendsByMonth($year: Int!, $aggregatorId: ID) {
          getCommissionTrendsByMonth(year: $year, aggregatorId: $aggregatorId) {
            month
            earned
            paid
            pending
          }
        }
      `,
      variables: { year, aggregatorId },
    }).then(res => res.getCommissionTrendsByMonth),
}
