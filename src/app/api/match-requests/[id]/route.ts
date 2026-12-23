import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { updateMatchRequestSchema } from '@/lib/validators';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase konfiqurasiya edilməyib.' }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Giriş tələb olunur.' }, { status: 401 });

  const { data, error } = await supabase.rpc('leave_match_request', { p_request_id: id });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ penaltyApplied: Boolean(data) });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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

  const parsed = updateMatchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Yanlış status.' }, { status: 400 });
  }

  const { data: current, error: currentError } = await supabase
    .from('match_requests')
    .select('id, match_id, role, status, matches(organizer_id, needed_role_counts, needed_count, filled_players, max_players)')
    .eq('id', id)
    .maybeSingle();
  if (currentError || !current) return NextResponse.json({ error: 'Sorğu tapılmadı.' }, { status: 404 });
  const match = Array.isArray(current.matches) ? current.matches[0] : current.matches;
  if (!match || match.organizer_id !== user.id) {
    return NextResponse.json({ error: 'Bu sorğunu dəyişmək icazəniz yoxdur.' }, { status: 403 });
  }
  if (current.status !== 'pending') {
    return NextResponse.json({ error: 'Bu sorğu artıq cavablandırılıb.' }, { status: 409 });
  }

  const { data, error } = await supabase
    .from('match_requests')
    .update({ status: parsed.data.status })
    .eq('id', id)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!data) return NextResponse.json({ error: 'Sorğu artıq cavablandırılıb.' }, { status: 409 });

  if (parsed.data.status === 'accepted') {
    const roleCounts = { gk: 0, def: 0, fwd: 0, player: 0, ...(match.needed_role_counts ?? {}) };
    roleCounts[current.role as keyof typeof roleCounts] = Math.max(0, roleCounts[current.role as keyof typeof roleCounts] - 1);
    const nextNeededCount = Math.max(0, Number(match.needed_count ?? 0) - 1);
    const nextFilled = Math.min(Number(match.max_players ?? 0), Number(match.filled_players ?? 0) + 1);
    const roles = (Object.keys(roleCounts) as Array<keyof typeof roleCounts>).filter((role) => roleCounts[role] > 0);
    const { error: matchUpdateError } = await supabase.from('matches').update({
      needed_role_counts: roleCounts,
      needed_roles: roles,
      needed_role: roles[0] ?? current.role,
      needed_count: nextNeededCount,
      filled_players: nextFilled,
      status: nextFilled >= Number(match.max_players ?? 0) ? 'full' : 'open',
    }).eq('id', current.match_id);
    if (matchUpdateError) {
      await supabase.from('match_requests').update({ status: 'pending' }).eq('id', id).eq('status', 'accepted');
      return NextResponse.json({ error: matchUpdateError.message }, { status: 400 });
    }
  }

  return NextResponse.json({ request: data });
}
