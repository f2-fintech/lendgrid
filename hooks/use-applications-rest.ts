import useSWR from 'swr'
import { apiFetch } from '@/lib/http-client'
import { fetchMyOmsSubordinates, OmsSubordinateItem } from '@/lib/oms-teams-api'

type UseApplicationsProps = {
    page?: number
    limit?: number
    aggregatorId?: string
    status?: string
    search?: string
    enabled?: boolean
    companyIdOverride?: string
    salesUserId?: string | number
    teamScope?: boolean
    memberId?: string | number
    designation?: string
    startDate?: string | null
    endDate?: string | null
}

export interface CustomerApplication {
    applicationAmount: string;
    applicationDate: string;
    applicationId: number;
    applicationNumber: number;
    applicationProvider: string;
    applicationTenure: number;
    companyId: number;

    customerContact: string;
    customerDesignation: string;
    customerEmail: string;
    customerId: number;
    customerLocation: string;
    customerName: string;
    customerPAN: string;
    customerProfileImage: string[];
    customerState: string;

    loanCategory: 'secured' | 'unsecured';
    loanType: string;
    loanStatus: string;
    appliedBy?: number | null;
    appliedByName?: string | null;
}

type ApplicationsResponse = {
    results: CustomerApplication[];
    count: number
    pages: number
}

export function useApplicationsRest({
    page = 1,
    limit = 10,
    aggregatorId,
    status,
    search,
    enabled = true,
    companyIdOverride,
    salesUserId,
    teamScope,
    memberId,
    designation,
    startDate,
    endDate,
}: UseApplicationsProps) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    })

    if (companyIdOverride && companyIdOverride !== 'all') {
        params.append('companyId', String(companyIdOverride));
    }
    // if (aggregatorId) params.append('appliedBy', aggregatorId)
    if (salesUserId) {
        const isNumeric = /^\d+$/.test(String(salesUserId));
        if (isNumeric) {
            params.append('appliedBy', String(salesUserId));
            if (teamScope) {
                params.append('teamScope', 'true');
                if (designation) params.append('designation', designation);
                if (memberId && /^\d+$/.test(String(memberId))) {
                    params.append('memberId', String(memberId));
                }
            }
        } else {
            params.append('aggregatorMemberId', String(salesUserId));
        }
    }
    if (status) params.append('status', status)
    if (search) params.append('search', search)
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)

    const key = enabled ? `/get-customer-loan-applications?${params.toString()}&_cid=${companyIdOverride ?? ''}` : null

    const { data, error, isLoading, mutate } = useSWR<{
        statusCode: number
        message: string
        data: ApplicationsResponse
    }>(key, (url: string) => apiFetch<{
        statusCode: number
        message: string
        data: ApplicationsResponse
    }>(url))

    return {
        data: data?.data,
        isLoading,
        error,
        refetch: () => mutate(),
    }
}

export function useOmsSubordinates(
    userId?: string | number,
    designation?: string,
    enabled: boolean = true
) {
    const isNumeric = Boolean(userId && /^\d+$/.test(String(userId)));
    const key = enabled && isNumeric ? `oms-subordinates-${userId}-${designation || ''}` : null;

    const { data, error, isLoading } = useSWR<OmsSubordinateItem[]>(
        key,
        () => fetchMyOmsSubordinates(userId!, designation),
        { revalidateOnFocus: false }
    );

    return {
        subordinates: data ?? [],
        isLoading,
        error,
    };
}

/**
 * Hook to fetch application count for a specific company/aggregator
 */
export function useApplicationCount(
    companyId: number | undefined,
    userRole?: 'super_admin' | 'aggregator_admin'
) {
    const key = userRole === 'super_admin' && companyId ? `/application/count-${companyId}` : '/application/count'

    const { data, error, isLoading } = useSWR<{
        success: boolean
        data: number
    }>(
        key,
        () => {
            if (userRole === 'super_admin' && companyId) {
                return apiFetch('/application/count', {
                    headers: {
                        'Companyid': companyId!.toString(),
                    },
                })
            }
            // AGGREGATOR: auto Companyid from buildHeaders()
            return apiFetch('/application/count')
        },
        {
            revalidateOnFocus: false,
            revalidateOnReconnect: false,
        }
    )

    return {
        count: data?.data ?? 0,
        isLoading,
        error,
    }
}
