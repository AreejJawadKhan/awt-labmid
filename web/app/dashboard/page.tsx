import { redirect } from 'next/navigation';
import Dashboard from '@/components/Dashboard';
import { getSession } from '@/lib/auth';

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ resource?: string }> }) {
  const session = await getSession();
  if (!session) redirect('/login?callbackUrl=/dashboard');
  if (session.user.role === 'staff') redirect('/staff');
  const { resource } = await searchParams;
  return <Dashboard initialResourceId={resource && /^\d+$/.test(resource) ? resource : undefined} />;
}
