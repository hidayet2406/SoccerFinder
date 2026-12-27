import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createGoalkeeperListingSchema } from '@/lib/validators';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in to edit your listing.' }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = createGoalkeeperListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid listing details.' }, { status: 400 });
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('full_name, phone')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 });
  if (!profile?.full_name?.trim() || !profile.phone) {
    return NextResponse.json({ error: 'Complete your profile with your name and phone number before editing.' }, { status: 400 });
  }

  const { id } = await params;
  const { data, error } = await supabase
    .from('goalkeeper_listings')
    .update({
      display_name: profile.full_name.trim(),
      district: parsed.data.district,
      price_per_match: parsed.data.price_per_match,
      available_times: parsed.data.available_times,
      experience: parsed.data.experience || null,
      phone: profile.phone,
    })
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: 'Listing was not found or does not belong to you.' }, { status: 404 });
  return NextResponse.json({ listing: data });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in to delete your listing.' }, { status: 401 });

  const { id } = await params;
  const { data, error } = await supabase
    .from('goalkeeper_listings')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: 'Listing was not found or does not belong to you.' }, { status: 404 });
  return NextResponse.json({ success: true });
}
