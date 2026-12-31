import { gqlFetch } from './http-client'

export interface PartnerCampaign {
  _id: string
  title: string
  subtitle?: string
  countdownTitle?: string
  countdownSubtitle?: string
  emailSubject: string
  introText: string
  sectionHeading?: string
  highlights: string[]
  closingText?: string
  signature?: string
  hashtag?: string
  bannerUrl?: string
  countdownTargetAt: string
  visibleFrom: string
  visibleUntil: string
  targetRoles: string[]
  isActive: boolean
  emailSentCount: number
  emailFailedCount: number
  lastEmailSentAt?: string | null
  pushSentCount: number
  lastPushSentAt?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface ActivePartnerCampaignResponse {
  campaign?: PartnerCampaign | null
  serverTime: string
}

export interface UpsertPartnerCampaignInput {
  id?: string
  title: string
  subtitle?: string
  countdownTitle?: string
  countdownSubtitle?: string
  emailSubject: string
  introText: string
  sectionHeading?: string
  highlights?: string[]
  closingText?: string
  signature?: string
  hashtag?: string
  bannerUrl?: string
  countdownTargetAt: string
  visibleFrom: string
  visibleUntil: string
  targetRoles?: string[]
  isActive?: boolean
}

export interface CampaignActionResponse {
  success: boolean
  message: string
  sentCount?: number
  failedCount?: number
  pushCount?: number
}

const CAMPAIGN_FIELDS = `
  _id
  title
  subtitle
  countdownTitle
  countdownSubtitle
  emailSubject
  introText
  sectionHeading
  highlights
  closingText
  signature
  hashtag
  bannerUrl
  countdownTargetAt
  visibleFrom
  visibleUntil
  targetRoles
  isActive
  emailSentCount
  emailFailedCount
  lastEmailSentAt
  pushSentCount
  lastPushSentAt
  createdAt
  updatedAt
`

export const campaignsApi = {
  getActive: async (): Promise<ActivePartnerCampaignResponse> => {
    const data = await gqlFetch<{ getActivePartnerCampaign: ActivePartnerCampaignResponse }>({
      query: `
        query GetActivePartnerCampaign {
          getActivePartnerCampaign {
            serverTime
            campaign {
              ${CAMPAIGN_FIELDS}
            }
          }
        }
      `,
    })
    return data.getActivePartnerCampaign
  },

  listAll: async (): Promise<PartnerCampaign[]> => {
    const data = await gqlFetch<{ getPartnerCampaigns: PartnerCampaign[] }>({
      query: `
        query GetPartnerCampaigns {
          getPartnerCampaigns {
            ${CAMPAIGN_FIELDS}
          }
        }
      `,
    })
    return data.getPartnerCampaigns || []
  },

  upsert: async (input: UpsertPartnerCampaignInput): Promise<PartnerCampaign> => {
    const data = await gqlFetch<{ upsertPartnerCampaign: PartnerCampaign }>({
      query: `
        mutation UpsertPartnerCampaign($input: UpsertPartnerCampaignInput!) {
          upsertPartnerCampaign(input: $input) {
            ${CAMPAIGN_FIELDS}
          }
        }
      `,
      variables: { input },
    })
    return data.upsertPartnerCampaign
  },

  remove: async (id: string): Promise<CampaignActionResponse> => {
    const data = await gqlFetch<{ deletePartnerCampaign: CampaignActionResponse }>({
      query: `
        mutation DeletePartnerCampaign($id: ID!) {
          deletePartnerCampaign(id: $id) {
            success
            message
          }
        }
      `,
      variables: { id },
    })
    return data.deletePartnerCampaign
  },

  sendTestEmail: async (input: {
    campaignId: string
    testEmail: string
    recipientName?: string
  }): Promise<CampaignActionResponse> => {
    const data = await gqlFetch<{ sendCampaignTestEmail: CampaignActionResponse }>({
      query: `
        mutation SendCampaignTestEmail($input: SendCampaignTestEmailInput!) {
          sendCampaignTestEmail(input: $input) {
            success
            message
            sentCount
            failedCount
          }
        }
      `,
      variables: { input },
    })
    return data.sendCampaignTestEmail
  },

  sendBroadcast: async (input: {
    campaignId: string
    sendEmail: boolean
    sendNotification: boolean
  }): Promise<CampaignActionResponse> => {
    const data = await gqlFetch<{ sendCampaignBroadcast: CampaignActionResponse }>({
      query: `
        mutation SendCampaignBroadcast($input: SendCampaignBroadcastInput!) {
          sendCampaignBroadcast(input: $input) {
            success
            message
            sentCount
            failedCount
            pushCount
          }
        }
      `,
      variables: { input },
    })
    return data.sendCampaignBroadcast
  },
}
