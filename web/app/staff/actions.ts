'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { getApiToken, getSession } from '@/lib/auth';
import { correlationIdOf } from '@/lib/logger';

export async function changeStatus(formData: FormData) {
  // Server Actions are public endpoints, so check the role here too
  const session = await getSession();
  if (session?.user.role !== 'staff') redirect('/login?callbackUrl=/staff');

  const id = Number(formData.get('id'));
  if (!Number.isInteger(id) || id <= 0) redirect('/staff');
  const res = await apiFetch(`/api/v1/bookings/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: formData.get('status') }),
    token: await getApiToken(),
    correlationId: correlationIdOf(await headers()),
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    redirect(`/staff?${new URLSearchParams({ error: body?.error?.message ?? 'Update failed' })}`);
  }
  revalidatePath('/staff');
  redirect('/staff');
}
