import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { birthdaysApi } from '@/lib/birthdays-api'
import { queryKeys } from '@/lib/query-keys'
import { useToast } from '@/hooks/use-toast'
import {
  CustomerBirthdaysResponse,
  MarkBirthdayWishedInput,
} from '@/lib/api-types'

export function useCustomerBirthdays(
  employeeId: string,
  month?: number,
  year?: number
) {
  return useQuery({
    queryKey: queryKeys.birthdays.month(employeeId, year, month),
    queryFn: () => birthdaysApi.getCustomerBirthdays(month, year),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    placeholderData: (previous, query) => query?.queryKey[1] === employeeId ? previous : undefined,
    enabled: Boolean(employeeId),
  })
}

export function useMarkBirthdayWished(employeeId: string) {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (input: MarkBirthdayWishedInput) =>
      birthdaysApi.markBirthdayWished(input),
    onSuccess: (res, variables) => {
      queryClient.setQueriesData<CustomerBirthdaysResponse>(
        { queryKey: queryKeys.birthdays.list(employeeId) },
        (prev) => {
          if (!prev) return prev
          const updatedData = prev.data.map((item) =>
            item.customerId === variables.customerId &&
            item.wishYear === variables.wishYear
              ? {
                  ...item,
                  isWished: true,
                  wishedAt: res.wishedAt,
                  lastWishedMessage: variables.message,
                }
              : item
          )
          return {
            ...prev,
            data: updatedData,
            summary: {
              todayCount: updatedData.filter(
                (d) => d.bucket === 'TODAY' && !d.isWished
              ).length,
              upcomingCount: updatedData.filter(
                (d) => d.bucket === 'UPCOMING' && !d.isWished
              ).length,
              missedCount: updatedData.filter(
                (d) => d.bucket === 'MISSED' && !d.isWished
              ).length,
              wishedCount: updatedData.filter((d) => d.isWished).length,
              totalCount: updatedData.length,
            },
          }
        }
      )
      toast({
        title: 'Birthday Wish Logged',
        description: `Marked ${variables.customerName} as wished for ${variables.wishYear}.`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Could not save wish status',
        description: error.message || 'Please try again.',
        variant: 'destructive',
      })
    },
  })
}
