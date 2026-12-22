import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase konfiqurasiya edilməyib.' }, { status: 503 });
  const { id } = await params;
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, district, position, rating')
    .eq('id', id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Profil tapılmadı.' }, { status: 404 });
  let userRating: number | null = null;
  if (user) {
    const { data: vote } = await supabase.from('profile_ratings').select('rating').eq('profile_id', id).eq('rater_id', user.id).maybeSingle();
    userRating = vote?.rating ?? null;
  }
  return NextResponse.json({ profile: {
    full_name: data.full_name || 'Oyun təşkilatçısı',
    district: data.district || 'Bakı',
    position: data.position || 'MID',
    rating: Number(data.rating ?? 5),
    user_rating: userRating,
  } });
}
