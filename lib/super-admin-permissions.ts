"use client"

import { useMemo } from "react"
import { useAuth } from "./auth"
import { decodeJwt, getCookie } from "./utils"

/**
 * Restricted Super Admin (Operations / Ops Admin) accounts.
 * Stored with role `super_admin` in MongoDB so all existing backend queries work
 * without server changes, while LendGrid Web restricts destructive & profile-edit actions:
 * - Allowed: View Super Admin portal, Edit Payout Slabs, Approve/Reject KYC,
 *            Manage Payouts, Edit/Save Mail & Campaign Templates.
 * - Blocked: Delete anything, Change profile/account info, Send broadcast/test emails.
 */
export const RESTRICTED_SUPER_ADMIN_EMAILS = new Set<string>([
  "opsadmin@f2fintech.com",
  "subadmin@f2fintech.com",
])

export interface SuperAdminPermissions {
  isRestricted: boolean
  roleLabel: string
  canDelete: boolean
  canEditProfiles: boolean
  canApproveKyc: boolean
  canEditSlabs: boolean
  canManagePayouts: boolean
  canEditMailTemplates: boolean
  canSendMail: boolean
}

export function isRestrictedSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false
  return RESTRICTED_SUPER_ADMIN_EMAILS.has(email.trim().toLowerCase())
}

export function getSuperAdminPermissions(email?: string | null): SuperAdminPermissions {
  const isRestricted = isRestrictedSuperAdminEmail(email)
  return {
    isRestricted,
    roleLabel: isRestricted ? "Ops Admin" : "Super Admin",
    canDelete: !isRestricted,
    canEditProfiles: !isRestricted,
    canApproveKyc: true,
    canEditSlabs: true,
    canManagePayouts: true,
    canEditMailTemplates: true,
    canSendMail: !isRestricted,
  }
}

function getCookieEmail(): string | null {
  if (typeof document === "undefined") return null
  const token = getCookie("lendgrid_cookie")
  if (!token) return null
  const decoded = decodeJwt(token)
  return typeof decoded?.email === "string" ? decoded.email : null
}

export function useSuperAdminPermissions(userOverride?: { email?: string | null } | null): SuperAdminPermissions {
  const { user } = useAuth()
  const resolvedEmail = userOverride?.email ?? user?.email ?? getCookieEmail()

  return useMemo(() => getSuperAdminPermissions(resolvedEmail), [resolvedEmail])
}
