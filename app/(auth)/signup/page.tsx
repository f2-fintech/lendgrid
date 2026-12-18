import { SignupForm } from '@/components/auth/signup-form'
import { MobileRedirect } from '@/components/auth/mobile-redirect'

export default function SignupPage() {
  return (
    <>
      <MobileRedirect />
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <SignupForm />
      </div>
    </>
  )
}
