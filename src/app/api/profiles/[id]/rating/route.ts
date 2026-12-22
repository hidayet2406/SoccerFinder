import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const ratingSchema = z.object({ rating: z.coerce.number().int().min(1).max(5) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase konfiqurasiya edilməyib.' }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Reytinq vermək üçün hesaba daxil olun.' }, { status: 401 });
  const { id: profileId } = await params;
  if (profileId === user.id) return NextResponse.json({ error: 'Öz profilinizə reytinq verə bilməzsiniz.' }, { status: 400 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Yanlış sorğu formatı.' }, { status: 400 }); }
  const parsed = ratingSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Reytinq 1 və 5 arasında olmalıdır.' }, { status: 400 });

  const { data: profile } = await supabase.from('profiles').select('id').eq('id', profileId).maybeSingle();
  if (!profile) return NextResponse.json({ error: 'Profil tapılmadı.' }, { status: 404 });

  const { error } = await supabase.from('profile_ratings').upsert({
    profile_id: profileId,
    rater_id: user.id,
    rating: parsed.data.rating,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'profile_id,rater_id' });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const { data: updatedProfile } = await supabase.from('profiles').select('rating').eq('id', profileId).single();
  if (!updatedProfile) return NextResponse.json({ error: 'Reytinq yenilənmədi.' }, { status: 500 });
  return NextResponse.json({ rating: Number(updatedProfile.rating) });
}
