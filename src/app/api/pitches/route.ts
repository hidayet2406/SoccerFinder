import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { FALLBACK_PITCHES } from '@/lib/seed-data';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ pitches: FALLBACK_PITCHES, source: 'fallback' });
  }

  const { data, error } = await supabase
    .from('pitches')
    .select('*')
    .eq('is_active', true)
    .order('rating', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ pitches: data ?? [], source: 'supabase' });
}
