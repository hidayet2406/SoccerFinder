import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getDatabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

function skill(value: unknown): 'amateur' | 'intermediate' | 'pro' {
  return value === 'professional' ? 'pro' : value === 'intermediate' ? 'intermediate' : 'amateur';
}

function dateTime(value: unknown): string {
  return value ? new Date(String(value)).toLocaleString('sv-SE', { timeZone: 'Asia/Baku' }).replace('T', ' ') : '';
}

function errorResponse(message: string, status = 500) {
  return NextResponse.json({ error: message }, { status });
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === 'object') {
    const details = error as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown };
    const message = typeof details.message === 'string' ? details.message : '';
    const extra = [details.details, details.hint]
      .filter((value): value is string => typeof value === 'string' && value.length > 0)
      .join(' ');
    const code = typeof details.code === 'string' ? ` (${details.code})` : '';
    if (message) return `${message}${code}${extra ? ` — ${extra}` : ''}`;
  }
  return fallback;
}

async function getItems(db: SupabaseClient, resource: string) {
  if (resource === 'users') {
    const [{ data: profiles, error }, { data: ratings }, { data: matches }, { data: requests }, { data: listings }] = await Promise.all([
      db.from('profiles').select('*').order('created_at', { ascending: false }),
      db.from('profile_ratings').select('profile_id, rating, is_hidden'),
      db.from('matches').select('organizer_id'),
      db.from('match_requests').select('user_id'),
      db.from('goalkeeper_listings').select('user_id'),
    ]);
    if (error) throw error;
    const ratingGroups = new Map<string, number[]>();
    for (const vote of ratings ?? []) {
      if (vote.is_hidden) continue;
      ratingGroups.set(vote.profile_id, [...(ratingGroups.get(vote.profile_id) ?? []), vote.rating]);
    }
    return (profiles ?? []).map((profile) => {
      const votes = ratingGroups.get(profile.id) ?? [];
      return {
        id: profile.id,
        fullName: profile.full_name || 'Adsız istifadəçi',
        phone: profile.phone || '',
        district: '',
        skillLevel: skill(profile.skill_level),
        position: '',
        avgRating: votes.length ? votes.reduce((sum, value) => sum + value, 0) / votes.length : Number(profile.rating ?? 5),
        ratingsCount: votes.length,
        reliabilityScore: Number(profile.reliability_score ?? 100),
        createdAt: dateTime(profile.created_at),
        status: profile.is_suspended ? 'suspended' : 'active',
        matchesOrganized: (matches ?? []).filter((match) => match.organizer_id === profile.id).length,
        requestsSent: (requests ?? []).filter((request) => request.user_id === profile.id).length,
        gkListingsCount: (listings ?? []).filter((listing) => listing.user_id === profile.id).length,
        suspendReason: profile.suspension_reason || undefined,
      };
    });
  }

  if (resource === 'matches') {
    const [{ data: rows, error }, { data: requests }] = await Promise.all([
      db.from('matches').select('*').order('match_date', { ascending: false }).order('start_time', { ascending: false }),
      db.from('match_requests').select('match_id'),
    ]);
    if (error) throw error;
    return (rows ?? []).map((row) => ({
      id: row.id,
      venue: row.venue,
      district: row.district,
      matchDate: row.match_date,
      startTime: String(row.start_time).slice(0, 5),
      format: row.format,
      requiredSkillLevel: row.required_skill_level ?? 'amateur',
      organizerId: row.organizer_id || '',
      organizerName: row.organizer_name || 'Kapitan',
      organizerRating: Number.parseFloat(String(row.organizer_rating ?? '5').replace(/[^0-9.]/g, '')) || 5,
      filledPlayers: Number(row.filled_players ?? 0),
      maxPlayers: Number(row.max_players ?? 0),
      pricePerPlayer: Number(row.price_per_player ?? 0),
      urgent: Boolean(row.is_urgent),
      status: row.status,
      requiredRoles: row.needed_roles ?? [row.needed_role],
      amenities: row.amenities ?? [],
      createdAt: dateTime(row.created_at),
      requestsCount: (requests ?? []).filter((request) => request.match_id === row.id).length,
      moderationReason: row.moderation_reason || undefined,
    }));
  }

  if (resource === 'requests') {
    const { data, error } = await db.from('match_requests').select('*, matches(venue, match_date, start_time)').order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: row.id,
      matchId: row.match_id,
      matchVenue: row.matches?.venue ?? 'Oyun',
      matchDateTime: `${row.matches?.match_date ?? ''} · ${String(row.matches?.start_time ?? '').slice(0, 5)}`,
      applicantId: row.user_id,
      applicantName: row.player_name,
      applicantPhone: row.player_phone,
      role: row.role,
      status: row.status,
      createdAt: dateTime(row.created_at),
      moderationReason: row.moderation_reason || undefined,
    }));
  }

  if (resource === 'pitches') {
    const { data, error } = await db.from('pitches').select('*').order('name');
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      district: row.district,
      address: row.address,
      turf: row.turf,
      lighting: row.lighting,
      pricePerHour: row.price_per_hour,
      openHour: `${String(row.open_hour).padStart(2, '0')}:00`,
      closeHour: `${String(row.close_hour === 24 ? 24 : row.close_hour).padStart(2, '0')}:00`,
      rating: Number(row.rating ?? 5),
      isActive: row.is_active,
      amenities: row.amenities ?? [],
      imageUrl: row.image_url ?? '',
      previewVariant: 'outdoor',
      statusReason: row.status_reason || undefined,
    }));
  }

  if (resource === 'goalkeepers') {
    const { data, error } = await db.from('goalkeeper_listings').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      displayName: row.display_name,
      district: row.district,
      pricePerMatch: row.price_per_match,
      availableTimes: row.available_times,
      rating: Number(row.rating ?? 5),
      experience: row.experience ?? '',
      phone: row.phone ?? '',
      status: row.is_active ? 'active' : 'hidden',
      createdAt: dateTime(row.created_at),
      moderationReason: row.moderation_reason || undefined,
    }));
  }

  if (resource === 'ratings') {
    const [{ data, error }, { data: profiles }] = await Promise.all([
      db.from('profile_ratings').select('*').order('created_at', { ascending: false }),
      db.from('profiles').select('id, full_name'),
    ]);
    if (error) throw error;
    const names = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name || 'İstifadəçi']));
    return (data ?? []).map((row) => ({
      id: row.id,
      targetUserId: row.profile_id,
      targetUserName: names.get(row.profile_id) ?? 'İstifadəçi',
      reviewerUserId: row.rater_id,
      reviewerUserName: names.get(row.rater_id) ?? 'İstifadəçi',
      stars: row.rating,
      comment: '',
      createdAt: dateTime(row.created_at),
      isHidden: Boolean(row.is_hidden),
      hideReason: row.hide_reason || undefined,
    }));
  }

  if (resource === 'notifications') {
    const { data, error } = await db.from('admin_notification_logs').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: row.id,
      audience: row.audience,
      title: row.title,
      message: row.message,
      link: row.link,
      sentCount: row.sent_count,
      failedCount: row.failed_count,
      status: row.status,
      createdAt: dateTime(row.created_at),
    }));
  }

  if (resource === 'audit') {
    const { data, error } = await db.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(500);
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: row.id,
      timestamp: dateTime(row.created_at),
      actor: row.actor,
      module: row.module,
      action: row.action,
      resourceId: row.resource_id,
      resourceLabel: row.resource_label,
      reason: row.reason,
      changedFields: row.changed_fields ?? [],
    }));
  }

  if (resource === 'settings') {
    const { data, error } = await db.from('admin_settings').select('value').eq('key', 'general').maybeSingle();
    if (error) throw error;
    return data?.value ?? {};
  }

  if (resource === 'overview') {
    const [{ count: totalUsers }, { count: openMatches }, { count: pendingRequests }, { count: activeGoalkeepers }, { count: reviewRatings }] = await Promise.all([
      db.from('profiles').select('*', { count: 'exact', head: true }),
      db.from('matches').select('*', { count: 'exact', head: true }).in('status', ['open', 'full']),
      db.from('match_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      db.from('goalkeeper_listings').select('*', { count: 'exact', head: true }).eq('is_active', true),
      db.from('profile_ratings').select('*', { count: 'exact', head: true }).eq('is_hidden', true),
    ]);
    return { totalUsers: totalUsers ?? 0, openMatches: openMatches ?? 0, pendingRequests: pendingRequests ?? 0, activeGoalkeepers: activeGoalkeepers ?? 0, reviewRatings: reviewRatings ?? 0 };
  }

  throw new Error('Unknown admin resource');
}

async function writeAudit(db: SupabaseClient, resource: string, action: string, id: string, label: string, reason: string) {
  const { error } = await db.from('admin_audit_logs').insert({
    actor: process.env.ADMIN_USERNAME || 'admin',
    module: resource,
    action,
    resource_id: id,
    resource_label: label,
    reason,
  });
  if (error) throw error;
}

export async function GET(request: Request, context: { params: Promise<{ resource: string }> }) {
  if (!(await isAdminRequest(request))) return errorResponse('Admin girişi tələb olunur.', 401);
  const db = getDatabase();
  if (!db) return errorResponse('Supabase servis açarı server mühitində qurulmayıb.', 503);
  const { resource } = await context.params;
  try {
    const items = await getItems(db, resource);
    return NextResponse.json({ items });
  } catch (error) {
    console.error(`[admin:${resource}] GET failed`, error);
    return errorResponse(getErrorMessage(error, 'Admin məlumatları yüklənmədi.'));
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ resource: string }> }) {
  if (!(await isAdminRequest(request))) return errorResponse('Admin girişi tələb olunur.', 401);
  const db = getDatabase();
  if (!db) return errorResponse('Supabase servis açarı server mühitində qurulmayıb.', 503);
  const { resource } = await context.params;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return errorResponse('Sorğu məlumatı düzgün deyil.', 400); }
  const id = typeof body.id === 'string' ? body.id : '';
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!id) return errorResponse('Qeyd ID-si tələb olunur.', 400);

  try {
    let result: { data: any; error: any };
    if (resource === 'users') {
      result = await db.from('profiles').update({ is_suspended: body.status === 'suspended', suspension_reason: body.status === 'suspended' ? reason : null }).eq('id', id).select('*').single();
      if (!result.error) {
        const { error: authError } = await db.auth.admin.updateUserById(id, {
          ban_duration: body.status === 'suspended' ? '876000h' : 'none',
        });
        if (authError) throw authError;
      }
    } else if (resource === 'matches') {
      const update: Record<string, unknown> = {};
      if (typeof body.status === 'string') update.status = body.status === 'hidden' ? 'cancelled' : body.status;
      if (typeof body.reason === 'string') update.moderation_reason = reason;
      if (typeof body.venue === 'string') update.venue = body.venue;
      if (typeof body.district === 'string') update.district = body.district;
      if (typeof body.matchDate === 'string') update.match_date = body.matchDate;
      if (typeof body.startTime === 'string') update.start_time = body.startTime;
      if (typeof body.pricePerPlayer === 'number') update.price_per_player = body.pricePerPlayer;
      if (typeof body.urgent === 'boolean') update.is_urgent = body.urgent;
      if (typeof body.maxPlayers === 'number') update.max_players = body.maxPlayers;
      if (typeof body.filledPlayers === 'number') update.filled_players = body.filledPlayers;
      if (typeof body.format === 'string') update.format = body.format;
      if (typeof body.requiredSkillLevel === 'string') update.required_skill_level = body.requiredSkillLevel;
      if (Array.isArray(body.requiredRoles)) {
        update.needed_roles = body.requiredRoles;
        update.needed_role = body.requiredRoles[0] ?? 'player';
      }
      result = await db.from('matches').update(update).eq('id', id).select('*').single();
      if (body.status === 'cancelled' && body.notifyUser === true && result.data?.organizer_id) {
        await db.from('notifications').insert({ user_id: result.data.organizer_id, type: 'admin_match_update', title: 'Oyun ləğv edildi', message: `${result.data.venue}: ${reason}`, link: '/profile' });
      }
    } else if (resource === 'requests') {
      result = await db.from('match_requests').update({ status: body.status, moderation_reason: reason || null }).eq('id', id).select('*').single();
    } else if (resource === 'pitches') {
      const update = {
        name: body.name, district: body.district, address: body.address, turf: body.turf,
        lighting: body.lighting, price_per_hour: body.pricePerHour, open_hour: Number(String(body.openHour ?? '09').slice(0, 2)),
        close_hour: Number(String(body.closeHour ?? '23').slice(0, 2)) || 24, amenities: body.amenities,
        image_url: body.imageUrl, is_active: body.isActive, status_reason: reason || null,
      };
      result = await db.from('pitches').update(update).eq('id', id).select('*').single();
    } else if (resource === 'goalkeepers') {
      result = await db.from('goalkeeper_listings').update({ is_active: body.status === 'active', moderation_reason: reason || null }).eq('id', id).select('*').single();
    } else if (resource === 'ratings') {
      result = await db.from('profile_ratings').update({ is_hidden: body.isHidden === true, hide_reason: reason || null }).eq('id', id).select('*').single();
    } else {
      return errorResponse('Bu məlumat növü dəyişdirilə bilməz.', 400);
    }
    if (result.error) throw result.error;
    await writeAudit(db, resource, typeof body.action === 'string' ? body.action : 'update', id, String(body.label ?? id), reason);
    return NextResponse.json({ item: result.data });
  } catch (error) {
    console.error(`[admin:${resource}] PATCH failed`, error);
    return errorResponse(getErrorMessage(error, 'Dəyişiklik yadda saxlanmadı.'));
  }
}

export async function POST(request: Request, context: { params: Promise<{ resource: string }> }) {
  if (!(await isAdminRequest(request))) return errorResponse('Admin girişi tələb olunur.', 401);
  const db = getDatabase();
  if (!db) return errorResponse('Supabase servis açarı server mühitində qurulmayıb.', 503);
  const { resource } = await context.params;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return errorResponse('Sorğu məlumatı düzgün deyil.', 400); }
  try {
    if (resource === 'pitches') {
      const { data, error } = await db.from('pitches').insert({
        name: body.name, district: body.district, address: body.address,
        turf: body.turf, lighting: body.lighting, price_per_hour: body.pricePerHour,
        open_hour: Number(String(body.openHour ?? '09').slice(0, 2)),
        close_hour: Number(String(body.closeHour ?? '23').slice(0, 2)) || 24,
        amenities: body.amenities ?? [], image_url: body.imageUrl || null,
        is_active: body.isActive !== false,
      }).select('*').single();
      if (error) throw error;
      await writeAudit(db, resource, 'create', data.id, data.name, 'Yeni meydança yaradıldı');
      return NextResponse.json({ item: data }, { status: 201 });
    }
    if (resource === 'notifications') {
      const audience = String(body.audience ?? 'all');
      let query = db.from('profiles').select('id').eq('is_suspended', false);
      if (audience === 'goalkeepers') {
        const { data: listings, error } = await db.from('goalkeeper_listings').select('user_id').eq('is_active', true);
        if (error) throw error;
        query = query.in('id', (listings ?? []).map((listing) => listing.user_id));
      }
      const { data: profiles, error } = await query;
      if (error) throw error;
      const targets = profiles ?? [];
      if (targets.length) {
        const notifications = targets.map((profile) => ({ user_id: profile.id, type: 'admin', title: String(body.title ?? ''), message: String(body.message ?? ''), link: String(body.link || '/') }));
        const { error: insertError } = await db.from('notifications').insert(notifications);
        if (insertError) throw insertError;
      }
      const { data, error: logError } = await db.from('admin_notification_logs').insert({
        audience, title: body.title, message: body.message, link: body.link || '/', sent_count: targets.length, failed_count: 0, status: 'sent',
      }).select('*').single();
      if (logError) throw logError;
      await writeAudit(db, resource, 'send', data.id, data.title, `Bildiriş ${targets.length} istifadəçiyə göndərildi`);
      return NextResponse.json({ item: data }, { status: 201 });
    }
    if (resource === 'settings') {
      const { data, error } = await db.from('admin_settings').upsert({ key: 'general', value: body, updated_at: new Date().toISOString() }).select('*').single();
      if (error) throw error;
      await writeAudit(db, resource, 'update', 'general', 'Ümumi parametrlər', 'Admin parametrləri yeniləndi');
      return NextResponse.json({ item: data });
    }
    return errorResponse('Bu məlumat növü yaradıla bilməz.', 400);
  } catch (error) {
    console.error(`[admin:${resource}] POST failed`, error);
    return errorResponse(getErrorMessage(error, 'Məlumat yadda saxlanmadı.'));
  }
}
