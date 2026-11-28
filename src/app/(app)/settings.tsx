import { useSession } from '@/features/auth';
import { SettingsScreen } from '@/features/settings';

export default function SettingsRoute() {
  const session = useSession();
  if (session.status !== 'signed-in') return null;
  return <SettingsScreen user={session.user} />;
}
