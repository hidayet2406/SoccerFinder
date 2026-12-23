import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { updateProfileSchema } from '@/lib/validators';

export async function GET() {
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

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ profile: data });
}

export async function PATCH(request: Request) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Yanlış JSON formatı.' }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validasiya xətası.' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
      skill_level: parsed.data.skill_level,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const { error: metadataError } = await supabase.auth.updateUser({
    data: {
      ...(user.user_metadata ?? {}),
      full_name: data.full_name,
      name: data.full_name,
      display_name: data.full_name,
    },
  });
  if (metadataError) {
    return NextResponse.json({ error: metadataError.message }, { status: 400 });
  }

  const { error: matchesError } = await supabase
    .from('matches')
    .update({ organizer_name: data.full_name })
    .eq('organizer_id', user.id);
  if (matchesError) {
    return NextResponse.json({ error: matchesError.message }, { status: 400 });
  }

  return NextResponse.json({ profile: data });
}
