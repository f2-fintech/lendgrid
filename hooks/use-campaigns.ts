import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { campaignsApi, type UpsertPartnerCampaignInput } from '@/lib/campaigns-api'

export const campaignKeys = {
  active: ['partner-campaign', 'active'] as const,
  list: ['partner-campaign', 'list'] as const,
}

export function useActivePartnerCampaign(enabled: boolean = true) {
  return useQuery({
    queryKey: campaignKeys.active,
    queryFn: () => campaignsApi.getActive(),
    enabled,
    staleTime: 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  })
}

export function usePartnerCampaigns(enabled: boolean = true) {
  return useQuery({
    queryKey: campaignKeys.list,
    queryFn: () => campaignsApi.listAll(),
    enabled,
  })
}

export function useUpsertPartnerCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: UpsertPartnerCampaignInput) => campaignsApi.upsert(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: campaignKeys.list })
      qc.invalidateQueries({ queryKey: campaignKeys.active })
    },
  })
}

export function useDeletePartnerCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => campaignsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: campaignKeys.list })
      qc.invalidateQueries({ queryKey: campaignKeys.active })
    },
  })
}

export function useSendCampaignTestEmail() {
  return useMutation({
    mutationFn: (input: { campaignId: string; testEmail: string; recipientName?: string }) =>
      campaignsApi.sendTestEmail(input),
  })
}

export function useSendCampaignBroadcast() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { campaignId: string; sendEmail: boolean; sendNotification: boolean }) =>
      campaignsApi.sendBroadcast(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: campaignKeys.list })
    },
  })
}
