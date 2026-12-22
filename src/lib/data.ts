import { createServerSupabaseClient } from './supabase/server';
import { FALLBACK_MATCHES, FALLBACK_METRICS, FALLBACK_PITCHES } from './seed-data';
import type { LiveMetrics, MatchFormat, MatchItem, PitchItem } from './types';

function mapDbMatchToItem(row: Record<string, unknown>): MatchItem {
  return {
    id: String(row.id),
    pitch_id: row.pitch_id ? String(row.pitch_id) : null,
    venue: String(row.venue),
    district: String(row.district),
    day: row.day_label === 'tomorrow' ? 'tomorrow' : 'today',
    match_date: row.match_date ? String(row.match_date) : undefined,
    time: String(row.start_time),
    format: (row.format as MatchFormat) || '6v6',
    required_skill_level: (['amateur', 'intermediate', 'professional'].includes(String(row.required_skill_level))
      ? row.required_skill_level
      : 'amateur') as MatchItem['required_skill_level'],
    role: (['gk', 'def', 'fwd', 'player'].includes(String(row.needed_role))
      ? String(row.needed_role)
      : 'player') as MatchItem['role'],
    roles: Array.isArray(row.needed_roles)
      ? row.needed_roles.filter((role): role is MatchItem['role'] => ['gk', 'def', 'fwd', 'player'].includes(String(role)))
      : undefined,
    roleCounts: row.needed_role_counts && typeof row.needed_role_counts === 'object'
      ? row.needed_role_counts as MatchItem['roleCounts']
      : undefined,
    price: Number(row.price_per_player ?? 12),
    urgent: Boolean(row.is_urgent),
    filled: Number(row.filled_players ?? 0),
    max: Number(row.max_players ?? 12),
    amenities: Array.isArray(row.amenities) ? row.amenities.map(String) : ['4G Süni Ot', 'LED'],
    host: String(row.organizer_name ?? 'Kapitan'),
    rating: String(row.organizer_rating ?? '4.9 ★'),
    organizer_id: row.organizer_id ? String(row.organizer_id) : null,
    status: (row.status as MatchItem['status']) || 'open',
  };
}

function mapDbPitchToItem(row: Record<string, unknown>): PitchItem {
  return {
    id: String(row.id),
    name: String(row.name),
    district: String(row.district),
    address: row.address ? String(row.address) : 'Bakı',
    rating: Number(row.rating ?? 4.8).toFixed(1),
    turf: String(row.turf ?? '4G FIFA Pro'),
    lighting: String(row.lighting ?? 'LED 1200 Lux'),
    price: Number(row.price_per_hour ?? 95),
    slots: Number(row.slots_tonight ?? 2),
    open_hour: Number(row.open_hour ?? 9),
    close_hour: Number(row.close_hour ?? 24),
    amenities: Array.isArray(row.amenities) ? row.amenities.map(String) : [],
    image_url: row.image_url ? String(row.image_url) : null,
  };
}

export async function getInitialLandingData(): Promise<{
  matches: MatchItem[];
  pitches: PitchItem[];
  metrics: LiveMetrics;
  usingSupabase: boolean;
}> {
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    return {
      matches: FALLBACK_MATCHES,
      pitches: FALLBACK_PITCHES,
      metrics: FALLBACK_METRICS,
      usingSupabase: false,
    };
  }

  try {
    const [matchesRes, pitchesRes, profilesCountRes, filledTodayRes] = await Promise.all([
      supabase
        .from('matches')
        .select('*')
        .in('status', ['open', 'full'])
        .order('is_urgent', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(24),
      supabase
        .from('pitches')
        .select('*')
        .eq('is_active', true)
        .order('rating', { ascending: false })
        .limit(20),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase
        .from('matches')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'full'),
    ]);

    let matches = FALLBACK_MATCHES;
    if (!matchesRes.error && matchesRes.data && matchesRes.data.length > 0) {
      const organizerIds = [...new Set(matchesRes.data.map((row) => row.organizer_id).filter((id): id is string => typeof id === 'string'))];
      const { data: organizerProfiles } = organizerIds.length
        ? await supabase.from('profiles').select('id, rating').in('id', organizerIds)
        : { data: [] };
      const currentRatings = new Map((organizerProfiles ?? []).map((profile) => [profile.id, Number(profile.rating ?? 5)]));
      matches = matchesRes.data.map((row) => {
        const item = mapDbMatchToItem(row as Record<string, unknown>);
        const rating = item.organizer_id ? currentRatings.get(item.organizer_id) : undefined;
        return rating === undefined ? item : { ...item, rating: `${rating.toFixed(1)} ★` };
      });
    }

    const pitches =
      !pitchesRes.error && pitchesRes.data && pitchesRes.data.length > 0
        ? pitchesRes.data.map((r) => mapDbPitchToItem(r as Record<string, unknown>))
        : FALLBACK_PITCHES;

    const dbProfiles = profilesCountRes.count ?? 0;
    const dbFilled = filledTodayRes.count ?? 0;

    return {
      matches,
      pitches,
      metrics: {
        activePlayers: dbProfiles > 0 ? dbProfiles : FALLBACK_METRICS.activePlayers,
        filledToday: dbFilled > 0 ? dbFilled : FALLBACK_METRICS.filledToday,
        avgFillMinutes: FALLBACK_METRICS.avgFillMinutes,
        showUpRate: FALLBACK_METRICS.showUpRate,
        activeMatchesCount: matches.length,
      },
      usingSupabase: true,
    };
  } catch {
    return {
      matches: FALLBACK_MATCHES,
      pitches: FALLBACK_PITCHES,
      metrics: FALLBACK_METRICS,
      usingSupabase: false,
    };
  }
}
