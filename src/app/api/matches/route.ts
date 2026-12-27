import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createMatchSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { FALLBACK_MATCHES } from '@/lib/seed-data';
import { getBakuDate } from '@/lib/match-date';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format');
  const urgent = searchParams.get('urgent') === 'true';

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    const filtered = FALLBACK_MATCHES.filter((m) => {
      const okFmt = !format || format === 'all' || m.format === format;
      const okUrg = !urgent || m.urgent;
      return okFmt && okUrg;
    });
    return NextResponse.json({ matches: filtered, source: 'fallback' });
  }

  let query = supabase
    .from('matches')
    .select('*')
    .in('status', ['open', 'full'])
    .order('is_urgent', { ascending: false })
    .order('created_at', { ascending: false });

  if (format && format !== 'all' && ['5v5', '6v6', '7v7'].includes(format)) {
    query = query.eq('format', format);
  }
  if (urgent) {
    query = query.eq('is_urgent', true);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const { data: { user } } = await supabase.auth.getUser();
  return NextResponse.json({
    matches: (data ?? []).map((match) => ({
      ...match,
      is_own: Boolean(user && match.organizer_id === user.id),
    })),
    source: 'supabase',
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`matches:post:${ip}`, 15, 60_000);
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
      { error: 'Oyun yaratmaq üçün əvvəlcə hesaba daxil olun.' },
      { status: 401 }
    );
  }

  const { data: existingActiveMatch, error: activeMatchError } = await supabase
    .from('matches')
    .select('id, venue')
    .eq('organizer_id', user.id)
    .in('status', ['open', 'full'])
    .limit(1)
    .maybeSingle();

  if (activeMatchError) {
    return NextResponse.json({ error: activeMatchError.message }, { status: 500 });
  }
  if (existingActiveMatch) {
    return NextResponse.json(
      { error: 'Eyni anda yalnız bir aktiv oyun yarada bilərsiniz.', activeMatch: existingActiveMatch },
      { status: 409 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Yanlış JSON formatı.' }, { status: 400 });
  }

  const parsed = createMatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validasiya xətası.' },
      { status: 400 }
    );
  }

  const { venue, district, format, required_skill_level, role_counts, needed_count, time, price, match_date, pitch_id } = parsed.data;
  const today = getBakuDate();
  if (match_date < today) return NextResponse.json({ error: 'Oyun tarixi keçmiş tarix ola bilməz.' }, { status: 400 });
  if (match_date === today) {
    const earliestTimestamp = Math.ceil((Date.now() + 15 * 60 * 1000) / 60_000) * 60_000;
    const earliest = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Baku', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .format(new Date(earliestTimestamp));
    if (time < earliest) return NextResponse.json({ error: 'Oyun vaxtı indiki vaxtdan ən azı 15 dəqiqə sonra olmalıdır.' }, { status: 400 });
  }
  const maxPlayers = format === '5v5' ? 10 : format === '7v7' ? 14 : 12;
  const roles = (Object.keys(role_counts) as Array<keyof typeof role_counts>).filter((key) => role_counts[key] > 0);
  const allocatedPlayers = Object.values(role_counts).reduce((sum, count) => sum + count, 0);
  if (allocatedPlayers !== needed_count) {
    return NextResponse.json({ error: 'Oyunçu sayı mövqelər üzrə bölgü ilə eyni olmalıdır.' }, { status: 400 });
  }
  if (needed_count >= maxPlayers) {
    return NextResponse.json({ error: 'Axtarılan oyunçu sayı formatın maksimum tutumundan az olmalıdır.' }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, rating')
    .eq('id', user.id)
    .maybeSingle();

  const day = match_date === today ? 'today' : 'tomorrow';

  const { data, error } = await supabase
    .from('matches')
    .insert({
      pitch_id: pitch_id || null,
      venue,
      district,
      match_date,
      start_time: time,
      day_label: day,
      format,
      required_skill_level,
      needed_role: roles[0],
      needed_roles: roles,
      needed_role_counts: role_counts,
      needed_count,
      max_players: maxPlayers,
      filled_players: maxPlayers - needed_count,
      price_per_player: price,
      is_urgent: match_date === today,
      status: 'open',
      amenities: ['4G Süni Ot', 'LED'],
      organizer_id: user.id,
      organizer_name:
        profile?.full_name?.trim() ||
        (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
        (typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim()) ||
        user.email?.split('@')[0] ||
        'Kapitan',
      organizer_rating: `${Number(profile?.rating ?? 5.0).toFixed(1)} ★`,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      match: {
        id: data.id,
        pitch_id: data.pitch_id,
        venue: data.venue,
        district: data.district,
        day: data.day_label,
        match_date: data.match_date,
        time: data.start_time,
        format: data.format,
        required_skill_level: data.required_skill_level ?? 'amateur',
        role: data.needed_role,
        roles: data.needed_roles ?? [data.needed_role],
        roleCounts: data.needed_role_counts ?? {},
        needed_count: data.needed_count,
        price: data.price_per_player,
        urgent: data.is_urgent,
        filled: data.filled_players,
        max: data.max_players,
        amenities: data.amenities ?? ['4G Süni Ot', 'LED'],
        host: data.organizer_name,
        rating: data.organizer_rating,
        organizer_id: data.organizer_id,
        status: data.status,
      },
    },
    { status: 201 }
  );
}
