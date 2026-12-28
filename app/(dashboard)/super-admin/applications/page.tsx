import { Suspense } from 'react'
import { SuperAdminApplications } from '@/components/dashboard/super-admin/SuperAdminApplications'

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading applications…</p>}>
      <SuperAdminApplications />
    </Suspense>
  )
}
