import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createMatchSchema } from '@/lib/validators';
import { getBakuDate } from '@/lib/match-date';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase konfiqurasiya edilməyib.' }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Dəyişiklik üçün hesaba daxil olun.' }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Yanlış JSON formatı.' }, { status: 400 }); }
  const parsed = createMatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Validasiya xətası.' }, { status: 400 });
  const { id } = await params;
  const { venue, district, format, required_skill_level, role_counts, needed_count, time, price, match_date } = parsed.data;
  const today = getBakuDate();
  if (match_date < today) return NextResponse.json({ error: 'Oyun tarixi keçmiş tarix ola bilməz.' }, { status: 400 });
  if (match_date === today) {
    const earliestTimestamp = Math.ceil((Date.now() + 15 * 60 * 1000) / 60_000) * 60_000;
    const earliest = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Baku', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(earliestTimestamp));
    if (time < earliest) return NextResponse.json({ error: 'Oyun vaxtı indiki vaxtdan ən azı 15 dəqiqə sonra olmalıdır.' }, { status: 400 });
  }
  const maxPlayers = format === '5v5' ? 10 : format === '7v7' ? 14 : 12;
  const roles = (Object.keys(role_counts) as Array<keyof typeof role_counts>).filter((key) => role_counts[key] > 0);
  const allocated = Object.values(role_counts).reduce((sum, count) => sum + count, 0);
  if (allocated !== needed_count || needed_count >= maxPlayers) return NextResponse.json({ error: 'Oyunçu sayı və mövqelər düzgün deyil.' }, { status: 400 });
  const day = match_date === today ? 'today' : 'tomorrow';
  const { data, error } = await supabase.from('matches').update({
    venue, district, format, required_skill_level, match_date, start_time: time, day_label: day,
    needed_role: roles[0], needed_roles: roles, needed_role_counts: role_counts,
    needed_count, max_players: maxPlayers, filled_players: Math.max(0, maxPlayers - needed_count),
    price_per_player: price, is_urgent: match_date === today, status: 'open',
  }).eq('id', id).eq('organizer_id', user.id).select('*').maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Oyun tapılmadı və ya onu dəyişmək icazəniz yoxdur.' }, { status: 404 });
  return NextResponse.json({ match: {
    id: data.id, pitch_id: data.pitch_id, venue: data.venue, district: data.district,
    day: data.day_label, match_date: data.match_date, time: data.start_time, format: data.format,
    role: data.needed_role, roles: data.needed_roles ?? [data.needed_role], roleCounts: data.needed_role_counts ?? {},
    required_skill_level: data.required_skill_level ?? 'amateur',
    price: data.price_per_player, urgent: data.is_urgent, filled: data.filled_players, max: data.max_players,
    amenities: data.amenities ?? [], host: data.organizer_name, rating: data.organizer_rating,
    organizer_id: data.organizer_id, status: data.status,
  } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase konfiqurasiya edilməyib.' }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Oyunu silmək üçün hesaba daxil olun.' }, { status: 401 });
  const { id } = await params;
  const { data, error } = await supabase.from('matches').delete().eq('id', id).eq('organizer_id', user.id).select('id').maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Oyun tapılmadı və ya onu silmək icazəniz yoxdur.' }, { status: 404 });
  return NextResponse.json({ success: true });
}
