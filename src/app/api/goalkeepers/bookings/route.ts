import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createGoalkeeperBookingSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`gk-book:post:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Çox sayda sorğu göndərdiniz.' }, { status: 429 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase konfiqurasiya edilməyib.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Qapıçı sifariş etmək üçün hesaba daxil olun.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Yanlış JSON formatı.' }, { status: 400 });
  }

  const parsed = createGoalkeeperBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validasiya xətası.' },
      { status: 400 }
    );
  }

  const { data: gk } = await supabase
    .from('goalkeeper_listings')
    .select('id, user_id')
    .eq('id', parsed.data.listing_id)
    .maybeSingle();

  if (!gk) {
    return NextResponse.json({ error: 'Qapıçı elanı tapılmadı.' }, { status: 404 });
  }

  if (gk.user_id === user.id) {
    return NextResponse.json(
      { error: 'Öz qapıçı elanınızı sifariş edə bilməzsiniz.' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('goalkeeper_bookings')
    .insert({
      listing_id: parsed.data.listing_id,
      booked_by: user.id,
      match_date: parsed.data.match_date,
      start_time: parsed.data.start_time,
      pitch_name: parsed.data.pitch_name,
      notes: parsed.data.notes || null,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ booking: data }, { status: 201 });
}
