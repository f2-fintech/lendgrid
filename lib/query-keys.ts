import { ApplicableFor, CommissionStatus, RuleStatus } from "./api-types"

// Query key factory for type-safe query keys
export const queryKeys = {
    // Users
    users: {
        all: ['users'] as const,
        profile: () => [...queryKeys.users.all, 'profile'] as const,
        byRole: (role: string, page?: number, limit?: number, status?: string, searchTerm?: string) =>
            [...queryKeys.users.all, 'role', role, { page, limit, status, searchTerm }] as const,
        list: (page?: number, limit?: number, status?: string) =>
            [...queryKeys.users.all, 'list', { page, limit, status }] as const,
        deletionRequests: (page?: number, limit?: number) =>
            [...queryKeys.users.all, 'deletionRequests', { page, limit }] as const,
    },

    // Aggregators
    aggregators: {
        all: ['aggregators'] as const,
        list: (page?: number, limit?: number, status?: string) =>
            [...queryKeys.aggregators.all, 'list', { page, limit, status }] as const,
        detail: (id: string) => [...queryKeys.aggregators.all, 'detail', id] as const,
        myProfile: () => [...queryKeys.aggregators.all, 'my-profile'] as const,
        byKycStatus: (status: string, page?: number, limit?: number) =>
            [...queryKeys.aggregators.all, 'kyc-status', status, { page, limit }] as const,
        search: (term: string, page?: number, limit?: number, status?: string) =>
            [...queryKeys.aggregators.all, 'search', term, { page, limit, status }] as const,
    },

    // Lenders
    lenders: {
        all: ['lenders'] as const,
        list: (page?: number, limit?: number) =>
            [...queryKeys.lenders.all, 'list', { page, limit }] as const,
        detail: (id: string) => [...queryKeys.lenders.all, 'detail', id] as const,
        myProfile: () => [...queryKeys.lenders.all, 'my-profile'] as const,
        byKycStatus: (status: string, page?: number, limit?: number) =>
            [...queryKeys.lenders.all, 'kyc-status', status, { page, limit }] as const,
        byType: (type: string, page?: number, limit?: number) =>
            [...queryKeys.lenders.all, 'type', type, { page, limit }] as const,
        search: (term: string, page?: number, limit?: number) =>
            [...queryKeys.lenders.all, 'search', term, { page, limit }] as const,
    },

    // Lender Branches
    branches: {
        all: ['branches'] as const,
        list: (page?: number, limit?: number) =>
            [...queryKeys.branches.all, 'list', { page, limit }] as const,
        detail: (id: string) => [...queryKeys.branches.all, 'detail', id] as const,
        byLender: (lenderId: string, page?: number, limit?: number) =>
            [...queryKeys.branches.all, 'lender', lenderId, { page, limit }] as const,
        myBranches: (page?: number, limit?: number) =>
            [...queryKeys.branches.all, 'my-branches', { page, limit }] as const,
        byStatus: (status: string, page?: number, limit?: number) =>
            [...queryKeys.branches.all, 'status', status, { page, limit }] as const,
        byLocation: (city?: string, state?: string, page?: number, limit?: number) =>
            [...queryKeys.branches.all, 'location', { city, state, page, limit }] as const,
        search: (term: string, page?: number, limit?: number) =>
            [...queryKeys.branches.all, 'search', term, { page, limit }] as const,
    },

    // Applications
    applications: {
        all: ['applications'] as const,
        list: (filters?: {
            page?: number
            limit?: number
            aggregatorId?: string
            lenderId?: string
            productId?: string
            status?: string
        }) => [...queryKeys.applications.all, 'list', filters] as const,
    },

    // Products
    products: {
        all: ['products'] as const,
        list: (page?: number, limit?: number, lenderId?: string) =>
            [...queryKeys.products.all, 'list', { page, limit, lenderId }] as const,
        myAssigned: (page?: number, limit?: number) =>
            [...queryKeys.products.all, 'my-assigned', { page, limit }] as const,
        assignedAggregators: (productId: string) =>
            [...queryKeys.products.all, 'assigned-aggregators', productId] as const,
    },

    // Commission Rules
    commissions: {
        all: ['commissions'] as const,
        rules: {
            all: ['commissions', 'rules'] as const,
            list: (filters?: {
                page?: number
                limit?: number
                productType?: string
                status?: RuleStatus
                applicableFor?: ApplicableFor
            }) => [...queryKeys.commissions.rules.all, 'list', filters] as const,
            detail: (id: string) => [...queryKeys.commissions.rules.all, 'detail', id] as const,
        },
        transactions: {
            all: ['commissions', 'transactions'] as const,
            list: (filters?: {
                page?: number
                limit?: number
                aggregatorId?: string
                status?: CommissionStatus
                productType?: string
            }) => [...queryKeys.commissions.transactions.all, 'list', filters] as const,
            groupedList: (filters?: {
                page?: number
                limit?: number
                aggregatorId?: string
                status?: CommissionStatus
                loanType?: string
                searchTerm?: string
                month?: number
                year?: number
            }) => [...queryKeys.commissions.transactions.all, 'grouped-list', filters] as const,
            groupSummaries: (filters?: {
                page?: number
                limit?: number
                aggregatorId?: string
                status?: CommissionStatus
                loanType?: string
                searchTerm?: string
                month?: number
                year?: number
            }) => [...queryKeys.commissions.transactions.all, 'group-summaries', filters] as const,
            byAggregator: (params: {
                companyId: number
                aggregatorId: string
                page?: number
                limit?: number
                status?: CommissionStatus
                loanType?: string
                searchTerm?: string
                month?: number
                year?: number
            }) => [...queryKeys.commissions.transactions.all, 'by-aggregator', params] as const,
            detail: (id: string) => [...queryKeys.commissions.transactions.all, 'detail', id] as const,
        },
    },

    // Notifications
    notifications: {
        all: ['notifications'] as const,
        list: (filters?: {
            page?: number
            limit?: number
            type?: string
            status?: string
            unreadOnly?: boolean
        }) => [...queryKeys.notifications.all, 'list', filters] as const,
        detail: (id: string) => [...queryKeys.notifications.all, 'detail', id] as const,
        stats: () => [...queryKeys.notifications.all, 'stats'] as const,
    },

    // KYC
    kyc: {
        all: ['kyc'] as const,
        get: () => [...queryKeys.kyc.all, 'get'] as const,
    },

    // Settings
    settings: {
        all: ['settings'] as const,
        get: () => [...queryKeys.settings.all, 'get'] as const,
    },

    // OMS Referrals
    omsReferrals: {
        all: ['omsReferrals'] as const,
        list: (params?: { page?: number; limit?: number; searchTerm?: string }) =>
            [...queryKeys.omsReferrals.all, 'list', params] as const,
        myCode: () => [...queryKeys.omsReferrals.all, 'myCode'] as const,
        partners: (omsEmployeeId?: string) =>
            [...queryKeys.omsReferrals.all, 'partners', omsEmployeeId] as const,
        partnerApps: (aggregatorProfileId?: string) =>
            [...queryKeys.omsReferrals.all, 'partnerApps', aggregatorProfileId] as const,
    },

    // Customer Birthdays (LendGrid Sales)
    birthdays: {
        all: ['birthdays'] as const,
        list: (employeeId: string) => [...queryKeys.birthdays.all, employeeId, 'list'] as const,
        month: (employeeId: string, year?: number, month?: number) =>
            [...queryKeys.birthdays.list(employeeId), { year, month }] as const,
    },

    // Super Admin Hierarchy Tree
    hierarchy: {
        all: ['hierarchy'] as const,
        roots: (filter: string, page: number, limit: number) =>
            [...queryKeys.hierarchy.all, 'roots', { filter, page, limit }] as const,
        children: (parentType: string, parentId: string) =>
            [...queryKeys.hierarchy.all, 'children', { parentType, parentId }] as const,
        search: (filter: string, query: string) =>
            [...queryKeys.hierarchy.all, 'search', { filter, query }] as const,
    },
} as const
