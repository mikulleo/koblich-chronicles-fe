import { MembershipShell } from '@/components/membership/membership-shell'

export default function MembershipLayout({ children }: { children: React.ReactNode }) {
  return <MembershipShell>{children}</MembershipShell>
}
