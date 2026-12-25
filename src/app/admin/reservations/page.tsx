import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ReservationContent } from '@/components/ReservationContent';
import { ADMIN_COOKIE_NAME, verifyAdminSession } from '@/lib/admin-session';

export default async function AdminReservationsPage() {
  const cookieStore = await cookies();
  const isAdmin = await verifyAdminSession(
    cookieStore.get(ADMIN_COOKIE_NAME)?.value,
    process.env.ADMIN_SESSION_SECRET
  );
  if (!isAdmin) redirect('/admin/login');

  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Yüklənir...</div>}>
      <ReservationContent />
    </Suspense>
  );
}
