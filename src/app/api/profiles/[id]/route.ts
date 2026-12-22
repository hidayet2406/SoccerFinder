import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase konfiqurasiya edilməyib.' }, { status: 503 });
  const { id } = await params;
  const { data: { user } } = await supabase.auth.getUser();
  const { data } = await supabase
    .from('profiles')
    .select('full_name, phone, rating, skill_level')
    .eq('id', id)
    .maybeSingle();
  let fullName = data?.full_name?.trim() || '';
  let rating = Number(data?.rating ?? 5);
  let skillLevel = data?.skill_level || 'amateur';

  // Some older accounts have a match but no profiles row. Use the public
  // organizer fields on that match so their organizer card still opens.
  if (!data || !fullName) {
    const { data: match } = await supabase
      .from('matches')
      .select('organizer_name, organizer_rating')
      .eq('organizer_id', id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (match) {
      fullName = match.organizer_name?.trim() || '';
      const matchRating = Number.parseFloat(String(match.organizer_rating ?? '').replace(/[^0-9.]/g, ''));
      if (Number.isFinite(matchRating)) rating = matchRating;
    }
  }
  if (!fullName) return NextResponse.json({ error: 'Profil tapılmadı.' }, { status: 404 });
  let userRating: number | null = null;
  if (user) {
    const { data: vote } = await supabase.rpc('get_my_profile_rating', { p_profile_id: id });
    userRating = vote ?? null;
  }
  return NextResponse.json({ profile: {
    full_name: fullName,
    phone: data?.phone?.trim() || null,
    skill_level: skillLevel,
    rating,
    user_rating: userRating,
  } });
}
