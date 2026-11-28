import { DashboardScreen } from '@/features/dashboard';
import { useSession } from '@/features/auth';

export default function DashboardRoute() {
  const session = useSession();
  if (session.status !== 'signed-in') return null;
  const firstName = session.user.name.split(' ')[0] ?? session.user.name;
  return <DashboardScreen firstName={firstName} />;
}
