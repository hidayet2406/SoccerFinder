import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createGoalkeeperListingSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const district = searchParams.get('district');

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ listings: [], source: 'fallback' });
  }

  let query = supabase
    .from('goalkeeper_listings')
    .select('*')
    .eq('is_active', true)
    .order('rating', { ascending: false })
    .order('created_at', { ascending: false });

  if (district && district !== 'all') {
    query = query.eq('district', district);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ listings: data ?? [], source: 'supabase' });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`gk-list:post:${ip}`, 10, 60_000);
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
      { error: 'Qapıçı kimi qeydiyyatdan keçmək üçün hesaba daxil olun.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Yanlış JSON formatı.' }, { status: 400 });
  }

  const parsed = createGoalkeeperListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validasiya xətası.' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('goalkeeper_listings')
    .insert({
      user_id: user.id,
      display_name: parsed.data.display_name,
      district: parsed.data.district,
      price_per_match: parsed.data.price_per_match,
      available_times: parsed.data.available_times,
      experience: parsed.data.experience || null,
      phone: parsed.data.phone,
      is_active: true,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ listing: data }, { status: 201 });
}
