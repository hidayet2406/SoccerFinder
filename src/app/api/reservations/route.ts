import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createReservationSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pitchId = searchParams.get('pitch_id');
  const date = searchParams.get('date');

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ reservations: [], bookedHours: [], source: 'fallback' });
  }

  if (pitchId && date) {
    const { data, error } = await supabase
      .from('reservations')
      .select('id, start_hour, duration_hours, status')
      .eq('pitch_id', pitchId)
      .eq('reservation_date', date)
      .eq('status', 'confirmed');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const bookedHours: number[] = [];
    for (const r of data ?? []) {
      const dur = Number(r.duration_hours || 1);
      for (let i = 0; i < dur; i++) {
        bookedHours.push(Number(r.start_hour) + i);
      }
    }

    return NextResponse.json({ bookedHours: Array.from(new Set(bookedHours)) });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Giriş tələb olunur.' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('reservations')
    .select('*, pitches(id, name, district, price_per_hour)')
    .eq('user_id', user.id)
    .order('reservation_date', { ascending: false })
    .order('start_hour', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ reservations: data ?? [] });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`reservations:post:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Çox sayda sorğu göndərdiniz. Bir az gözləyin.' },
      { status: 429 }
    );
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
      { error: 'Rezervasiya etmək üçün əvvəlcə hesaba daxil olun.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Yanlış JSON formatı.' }, { status: 400 });
  }

  const parsed = createReservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validasiya xətası.' },
      { status: 400 }
    );
  }

  const { pitch_id, reservation_date, start_hour, duration_hours, player_count, notes } =
    parsed.data;

  const { data, error } = await supabase
    .from('reservations')
    .insert({
      pitch_id,
      user_id: user.id,
      reservation_date,
      start_hour,
      duration_hours,
      player_count,
      status: 'confirmed',
      notes: notes || null,
    })
    .select('*, pitches(id, name, district, price_per_hour)')
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Bu tarix və saat artıq rezerv olunub. Başqa vaxt seçin.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ reservation: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID tələb olunur.' }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase konfiqurasiya edilməyib.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Giriş tələb olunur.' }, { status: 401 });
  }

  const { error } = await supabase
    .from('reservations')
    .update({ status: 'cancelled' })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
