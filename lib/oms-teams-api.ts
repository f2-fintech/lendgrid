import { apiFetch } from '@/lib/http-client';

export interface OmsUserItem {
  id: number;
  username: string;
  email: string;
  number?: string;
  designation?: string;
  role: string;
  status?: string;
}

export interface OmsTeamAssignment {
  id: number;
  member_id: number;
  supervisor_id: number;
  level: 'l1' | 'l2';
  role: string;
  member?: OmsUserItem;
  supervisor?: OmsUserItem;
}

export interface OmsSubordinateItem {
  id: number;
  username: string;
  designation?: string;
  email?: string;
  role?: string;
}

export async function fetchOmsSalesUsers(params: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
} = {}): Promise<{ results: OmsUserItem[]; count: number; pages: number }> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 200),
    role: params.role ?? 'sales',
  });
  if (params.search?.trim()) qs.set('search', params.search.trim());

  const res = await apiFetch<{ data?: { results: OmsUserItem[]; count: number; pages: number } }>(
    `/get-users?${qs.toString()}`,
    { skipCompanyId: true }
  );
  return res?.data ?? { results: [], count: 0, pages: 1 };
}

export async function updateOmsUserDesignation(userId: number, designation: string) {
  return apiFetch('/update-user', {
    method: 'PATCH',
    body: { id: Number(userId), designation },
    skipCompanyId: true,
  });
}

export async function fetchAllOmsTeamAssignments(role = 'sales'): Promise<OmsTeamAssignment[]> {
  const res = await apiFetch<{ data?: OmsTeamAssignment[] }>(
    `/teams/all?role=${encodeURIComponent(role)}`,
    { skipCompanyId: true }
  );
  return Array.isArray(res?.data) ? res.data : [];
}

export async function assignOmsTeamMember(payload: {
  memberId: number;
  supervisorId: number;
  level: 'l1' | 'l2';
  role?: string;
}) {
  return apiFetch('/teams/assign', {
    method: 'POST',
    body: { ...payload, role: payload.role ?? 'sales' },
    skipCompanyId: true,
  });
}

export async function removeOmsTeamMember(payload: {
  memberId: number;
  level: 'l1' | 'l2';
  role?: string;
}) {
  return apiFetch('/teams/remove', {
    method: 'DELETE',
    body: { ...payload, role: payload.role ?? 'sales' },
    skipCompanyId: true,
  });
}

export async function fetchMyOmsSubordinates(
  userId: string | number,
  designation?: string,
  role = 'sales'
): Promise<OmsSubordinateItem[]> {
  const qs = new URLSearchParams({ role });
  if (designation) qs.set('designation', designation);
  const res = await apiFetch<{ data?: OmsSubordinateItem[] }>(
    `/teams/my-subordinates/${userId}?${qs.toString()}`,
    { skipCompanyId: true }
  );
  return Array.isArray(res?.data) ? res.data : [];
}
