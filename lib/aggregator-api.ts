import { gqlFetch } from './http-client'
import type {
  AggregatorProfile,
  AggregatorDocuments,
  BusinessType,
  KYCStatus,
  PaginatedResponse,
  CreateResponse,
  AggregatorType,
} from './api-types'

export const aggregatorProfileApi = {
  /**
   * Create aggregator profile
   */
  create: (payload: {
    userId: string
    companyName: string
    isOmsEnabled?: boolean
    aggregatorType?: AggregatorType
    businessType?: BusinessType
    registeredAddress?: string
    city?: string
    state?: string
    pincode?: string
    gstNumber?: string
    panNumber?: string
    tanNumber?: string
    cinNumber?: string
    websiteUrl?: string
    pocName?: string
    documents?: AggregatorDocuments
    bankName?: string
    accountNumber?: string
    ifscCode?: string
    accountHolderName?: string
    isBankVerified?: boolean
    teamMembers?: string[]
    totalApplicationsSubmitted?: number
    totalApplicationsDisbursed?: number
    totalCommissionEarned?: number
    totalPaidOut?: number
    pendingPayout?: number
    createdBy?: string
  }) =>
    gqlFetch<{ createAggregatorProfile: CreateResponse<AggregatorProfile> }>({
      query: `
        mutation CreateAggregatorProfile($createInput: CreateAggregatorProfileDto!) {
          createAggregatorProfile(createInput: $createInput) {
            success
            message
            aggregatorProfile {
              _id
              userId
              companyName
              rank
              commissionRuleId
              businessType
              city
              state
              kycStatus
              referralCode
              createdAt
              createdBy
            }
          }
        }
      `,
      variables: { createInput: payload },
    }),

  /**
   * Get all aggregator profiles with pagination
   */
  findAll: (params?: { page?: number; limit?: number; status?: string }) =>
    gqlFetch<{ findAllAggregatorProfiles: PaginatedResponse<AggregatorProfile> }>({
      query: `
        query FindAllAggregatorProfiles($paginationArgs: PaginationQuery!, $status: Status) {
          findAllAggregatorProfiles(paginationArgs: $paginationArgs, status: $status) {
            success
            message
            results {
              _id
              userId
              companyName
              companyId
              aggregatorType
              isOmsEnabled
              rank
              commissionRuleId
              businessType
              yearOfEstablishment
              city
              state
              pincode
              kycStatus
              totalApplicationsSubmitted
              totalApplicationsDisbursed
              totalCommissionEarned
              totalDisbursedAmount
              pendingPayout
              referralCode
              fixedCommissionPercent
              lenderCommissions {
                lenderName
                commissionPercent
              }
              createdAt
              createdBy
              sourcingType
              omsReferredBy
              omsReferral {
                _id
                employeeName
                employeeCode
                referralCode
                designation
              }
              referredByAggregatorId
              referredByReferralCode
              referredByAggregator {
                _id
                companyName
                referralCode
                user {
                  username
                  email
                }
              }
              teamMemberUsers {
                _id
                username
                email
                contact
                status
                role
                }
              user {
                _id
                username
                email
                contact
                role
                status
                createdAt
                loginHistory
              }
            }
            count
            page
            pages
            activeCount
            inactiveCount
          }
        }
      `,
      variables: {
        paginationArgs: { page: params?.page || 1, limit: params?.limit || 10 },
        status: params?.status || null,
      },
    }),

  /**
   * Get aggregator profile by ID
   */
  findOne: (id: string) =>
    gqlFetch<{ findOneAggregatorProfile: AggregatorProfile }>({
      query: `
      query FindOneAggregatorProfile($id: ID!) {
        findOneAggregatorProfile(id: $id) {
          _id
          userId
          companyName
          companyId
          aggregatorType
          isOmsEnabled
          rank
          businessType
          hasRegisteredBusiness
          yearOfEstablishment
          registeredAddress
          city
          state
          pincode
          gstNumber
          panNumber
          aadhaarNumber
          tanNumber
          cinNumber
          websiteUrl
          documents {
            panCard
            aadhaarFront
            aadhaarBack
            gstCertificate
            incorporationCertificate
            bankStatement
            cancelledCheque
            addressProof
          }
          kycStatus
          kycRejectionReason
          kycApprovedAt
          bankName
          accountNumber
          ifscCode
          accountHolderName
          totalApplicationsSubmitted
          totalApplicationsDisbursed
          totalDisbursedAmount
          totalCommissionEarned
          totalPaidOut
          pendingPayout
          referralCode
          fixedCommissionPercent
          lenderCommissions {
            lenderName
            commissionPercent
          }
          createdAt
          updatedAt
          sourcingType
          omsReferredBy
          omsReferral {
            _id
            employeeName
            employeeCode
            referralCode
            designation
          }
          referredByAggregatorId
          referredByReferralCode
          referredByAggregator {
            _id
            companyName
            referralCode
            user {
              username
              email
            }
          }
          user {
            _id
            username
            email
            contact
            role
            status
            photoUrl
          }
          kycApprovedByUser {
            _id
            username
            email
            status
          }
          teamMemberUsers {
            _id
            username
            email
            contact
            role
            status
          }
        }
      }
    `,
      variables: { id },
    }),

  /**
   * Get current user's aggregator profile
   */
  getMyProfile: () =>
    gqlFetch<{ myAggregatorProfile: AggregatorProfile }>({
      query: `
        query MyAggregatorProfile {
          myAggregatorProfile {
            _id
            userId
            companyName
            companyId
            aggregatorType
            isOmsEnabled
            rank
            commissionRuleId
            businessType
            city
            state
            kycStatus
            totalApplicationsSubmitted
            totalApplicationsDisbursed
            totalCommissionEarned
            pendingPayout
            referralCode
            createdAt
            updatedAt
            user {
              _id
              username
              email
              contact
              role
              status
              photoUrl
            }
            teamMemberUsers {
              _id
              username
              email
              contact
              role
              status
              photoUrl
            }
          }
        }
      `,
    }),

  /**
   * Get aggregator profiles by KYC status
   */
  findByKycStatus: (kycStatus: KYCStatus, params?: { page?: number; limit?: number }) =>
    gqlFetch<{ aggregatorProfilesByKycStatus: PaginatedResponse<AggregatorProfile> }>({
      query: `
        query AggregatorProfilesByKycStatus($kycStatus: KYCStatus!, $paginationArgs: PaginationQuery!) {
          aggregatorProfilesByKycStatus(kycStatus: $kycStatus, paginationArgs: $paginationArgs) {
            success
            results {
              _id
              rank
              companyName
              city
              state
              kycStatus
              kycRejectionReason
              createdAt
              user {
                _id
                username
                email
                status
              }
            }
            count
            page
            pages
          }
        }
      `,
      variables: { kycStatus, paginationArgs: params || { page: 1, limit: 10 } },
    }),

  /**
   * Search aggregator profiles by company name
   */
  search: (searchTerm: string, params?: { page?: number; limit?: number; status?: string }) =>
    gqlFetch<{ searchAggregatorProfiles: PaginatedResponse<AggregatorProfile> }>({
      query: `
        query SearchAggregatorProfiles($searchTerm: String!, $paginationArgs: PaginationQuery!, $status: Status) {
          searchAggregatorProfiles(searchTerm: $searchTerm, paginationArgs: $paginationArgs, status: $status) {
            success
            results {
              _id
              userId
              companyName
              companyId
              aggregatorType
              isOmsEnabled
              rank
              commissionRuleId
              businessType
              city
              state
              pincode
              kycStatus
              totalApplicationsSubmitted
              totalApplicationsDisbursed
              totalCommissionEarned
              totalDisbursedAmount
              pendingPayout
              referralCode
              fixedCommissionPercent
              lenderCommissions {
                lenderName
                commissionPercent
              }
              createdAt
              createdBy
              sourcingType
              omsReferredBy
              omsReferral {
                _id
                employeeName
                employeeCode
                referralCode
                designation
              }
              referredByAggregatorId
              referredByReferralCode
              referredByAggregator {
                _id
                companyName
                referralCode
                user {
                  username
                  email
                }
              }
              teamMemberUsers {
                _id
                username
                email
                contact
                status
                role
              }
              user {
                _id
                username
                email
                contact
                role
                status
                createdAt
                loginHistory
              }
            }
            count
            page
            pages
          }
        }
      `,
      variables: {
        searchTerm,
        paginationArgs: { page: params?.page || 1, limit: params?.limit || 10 },
        status: params?.status || null,
      },
    }),

  /**
   * Update aggregator profile
   */
  update: (payload: {
    id: string
    companyName?: string
    isOmsEnabled?: boolean
    aggregatorType?: AggregatorType
    businessType?: BusinessType
    registeredAddress?: string
    city?: string
    state?: string
    pincode?: string
    gstNumber?: string
    panNumber?: string
    aadhaarNumber?: string
    websiteUrl?: string
    pocName?: string
    documents?: AggregatorDocuments
    bankName?: string
    accountNumber?: string
    ifscCode?: string
    accountHolderName?: string
    isBankVerified?: boolean
    teamMembers?: string[]
    totalApplicationsSubmitted?: number
    totalApplicationsDisbursed?: number
    totalCommissionEarned?: number
    totalPaidOut?: number
    pendingPayout?: number
    commissionRuleId?: string
    fixedCommissionPercent?: number
    lenderCommissions?: { lenderName: string; commissionPercent: number }[]
    updatedBy?: string
  }) =>
    gqlFetch<{ updateAggregatorProfile: AggregatorProfile }>({
      query: `
        mutation UpdateAggregatorProfile($updateInput: UpdateAggregatorProfileDto!) {
          updateAggregatorProfile(updateInput: $updateInput) {
            _id
            commissionRuleId
            fixedCommissionPercent
            companyName
            companyId
            kycStatus
            documents {
              panCard
              aadhaarFront
              aadhaarBack
              gstCertificate
              incorporationCertificate
              bankStatement
              cancelledCheque
              addressProof
            }
            updatedAt
          }
        }
      `,
      variables: { updateInput: payload },
    }),

  /**
   * Update KYC status (Admin only)
   */
  updateKycStatus: (id: string, kycStatus: KYCStatus, rejectionReason?: string) =>
    gqlFetch<{ updateAggregatorKycStatus: AggregatorProfile }>({
      query: `
        mutation UpdateAggregatorKycStatus($id: ID!, $kycStatus: KYCStatus!, $rejectionReason: String) {
          updateAggregatorKycStatus(id: $id, kycStatus: $kycStatus, rejectionReason: $rejectionReason) {
            _id
            kycStatus
            kycRejectionReason
            kycApprovedAt
            updatedAt
          }
        }
      `,
      variables: { id, kycStatus, rejectionReason },
    }),

  /**
   * Add team member
   */
  addTeamMember: (id: string, userId: string) =>
    gqlFetch<{ addTeamMember: AggregatorProfile }>({
      query: `
        mutation AddTeamMember($id: ID!, $userId: ID!) {
          addTeamMember(id: $id, userId: $userId) {
            _id
            teamMembers
            updatedAt
          }
        }
      `,
      variables: { id, userId },
    }),

  /**
   * Remove team member
   */
  removeTeamMember: (id: string, userId: string) =>
    gqlFetch<{ removeTeamMember: AggregatorProfile }>({
      query: `
        mutation RemoveTeamMember($id: ID!, $userId: ID!) {
          removeTeamMember(id: $id, userId: $userId) {
            _id
            teamMembers
            updatedAt
          }
        }
      `,
      variables: { id, userId },
    }),

  /**
   * Delete aggregator profile (soft delete)
   */
  remove: (id: string) =>
    gqlFetch<{ removeAggregatorProfile: AggregatorProfile }>({
      query: `
        mutation RemoveAggregatorProfile($id: ID!) {
          removeAggregatorProfile(id: $id) {
            _id
            deletedAt
          }
        }
      `,
      variables: { id },
    }),

  /**
   * Super Admin: Assign or update referral source for an aggregator
   */
  assignReferral: (input: {
    aggregatorProfileId: string
    sourceType: 'OMS' | 'AGGREGATOR' | 'DIRECT'
    omsEmployeeId?: string
    referredByAggregatorId?: string
  }) =>
    gqlFetch<{ assignAggregatorReferral: AggregatorProfile }>({
      query: `
        mutation AssignAggregatorReferral($input: AssignAggregatorReferralInput!) {
          assignAggregatorReferral(input: $input) {
            _id
            companyName
            sourcingType
            omsReferredBy
            omsReferral {
              _id
              employeeName
              employeeCode
              referralCode
              designation
            }
            referredByAggregatorId
            referredByReferralCode
            referredByAggregator {
              _id
              companyName
              referralCode
            }
          }
        }
      `,
      variables: { input },
    }),
}
