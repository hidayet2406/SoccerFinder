import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { joinMatchSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase konfiqurasiya edilməyib.' }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Giriş tələb olunur.' }, { status: 401 });

  const { data, error } = await supabase
    .from('match_requests')
    .select('id, match_id, user_id, player_name, player_phone, role, status, created_at, matches(id, venue, district, match_date, start_time, format, price_per_player, required_skill_level, needed_role_counts, needed_count, filled_players, max_players, organizer_id, organizer_name, organizer_rating, amenities, is_urgent)')
    .eq('user_id', user.id)
    .in('status', ['pending', 'accepted'])
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const organizerIds = [...new Set((data ?? []).flatMap((request) => {
    const matchRows = Array.isArray(request.matches) ? request.matches : request.matches ? [request.matches] : [];
    return matchRows.map((match) => match.organizer_id).filter((id): id is string => typeof id === 'string');
  }))];
  const { data: profiles } = organizerIds.length
    ? await supabase.from('profiles').select('id, rating').in('id', organizerIds)
    : { data: [] };
  const ratings = new Map((profiles ?? []).map((profile) => [profile.id, Number(profile.rating ?? 5)]));
  const requests = (data ?? []).map((request) => {
    const match = Array.isArray(request.matches) ? request.matches[0] : request.matches;
    const organizerId = match?.organizer_id;
    const rating = typeof organizerId === 'string' ? ratings.get(organizerId) : undefined;
    return !match
      ? { ...request, matches: null }
      : { ...request, matches: { ...match, organizer_rating: rating === undefined ? match.organizer_rating : `${rating.toFixed(1)} ★` } };
  });
  return NextResponse.json({ requests });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`match-req:post:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Çox sayda sorğu göndərdiniz. Bir az sonra yenidən cəhd edin.' },
      { status: 429 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase konfiqurasiya edilməyib.' },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Oyuna qoşulmaq üçün əvvəlcə hesaba daxil olun.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Yanlış JSON formatı.' }, { status: 400 });
  }

  const parsed = joinMatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validasiya xətası.' },
      { status: 400 }
    );
  }

  const { match_id, player_name, player_phone, role } = parsed.data;

  // Server-side self-join check
  const { data: match, error: matchErr } = await supabase
    .from('matches')
    .select('id, organizer_id, filled_players, max_players, status')
    .eq('id', match_id)
    .maybeSingle();

  if (matchErr || !match) {
    return NextResponse.json({ error: 'Oyun tapılmadı.' }, { status: 404 });
  }

  if (match.organizer_id && match.organizer_id === user.id) {
    return NextResponse.json(
      { error: 'Öz yaratdığınız oyuna qoşulma sorğusu göndərə bilməzsiniz.' },
      { status: 400 }
    );
  }

  if (match.status === 'full' || match.filled_players >= match.max_players) {
    return NextResponse.json({ error: 'Bu oyunda artıq boş yer yoxdur.' }, { status: 400 });
  }

  const { data: existingRequest, error: existingRequestError } = await supabase
    .from('match_requests')
    .select('id, status')
    .eq('match_id', match_id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (existingRequestError) return NextResponse.json({ error: existingRequestError.message }, { status: 400 });
  if (existingRequest && ['pending', 'accepted'].includes(existingRequest.status)) {
    return NextResponse.json({ error: 'Siz bu oyuna artıq qoşulma sorğusu göndərmisiniz.' }, { status: 409 });
  }

  if (existingRequest) {
    const { data, error } = await supabase
      .from('match_requests')
      .update({ player_name, player_phone, role, status: 'pending' })
      .eq('id', existingRequest.id)
      .select('*')
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ request: data }, { status: 201 });
  }

  const { data, error } = await supabase
    .from('match_requests')
    .insert({
      match_id,
      user_id: user.id,
      player_name,
      player_phone,
      role,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Siz bu oyuna artıq qoşulma sorğusu göndərmisiniz.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ request: data }, { status: 201 });
}
