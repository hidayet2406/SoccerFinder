export type Lang = 'az' | 'en' | 'ru';
export type Theme = 'light' | 'dark';
export type MatchFormat = '5v5' | '6v6' | '7v7';
export type PlayerRole = 'gk' | 'def' | 'fwd' | 'player' | 'mid';
export type SkillLevel = 'amateur' | 'intermediate' | 'professional';

export interface MatchItem {
  id: string;
  pitch_id?: string | null;
  venue: string;
  district: string;
  day: 'today' | 'tomorrow';
  match_date?: string;
  time: string;
  format: MatchFormat;
  required_skill_level?: SkillLevel;
  role: 'gk' | 'def' | 'fwd' | 'player';
  roles?: Array<'gk' | 'def' | 'fwd' | 'player'>;
  roleCounts?: Partial<Record<'gk' | 'def' | 'fwd' | 'player', number>>;
  price: number;
  urgent: boolean;
  filled: number;
  max: number;
  amenities: string[];
  host: string;
  rating: string;
  organizer_id?: string | null;
  is_own?: boolean;
  status?: 'open' | 'full' | 'cancelled' | 'completed';
}

export interface PitchItem {
  id: string;
  name: string;
  district: string;
  address?: string;
  rating: string;
  turf: string;
  lighting: string;
  price: number;
  slots: number;
  open_hour?: number;
  close_hour?: number;
  amenities?: string[];
  image_url?: string | null;
}

export interface LiveMetrics {
  activePlayers: number;
  filledToday: number;
  avgFillMinutes: number;
  showUpRate: number;
  activeMatchesCount: number;
}

export interface GoalkeeperListing {
  id: string;
  user_id: string;
  display_name: string;
  district: string;
  price_per_match: number;
  available_times: string;
  experience: string | null;
  phone: string | null;
  rating: number;
  is_active: boolean;
  created_at: string;
}

export interface ProfileRecord {
  id: string;
  full_name: string | null;
  phone: string | null;
  skill_level: SkillLevel;
  rating: number;
  reliability_score: number;
  avatar_url: string | null;
}

export interface MatchRequestRecord {
  id: string;
  match_id: string;
  user_id: string;
  player_name: string;
  player_phone: string;
  role: 'gk' | 'def' | 'fwd' | 'player';
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  created_at: string;
  matches?: {
    id: string;
    venue: string;
    district: string;
    start_time: string;
    match_date: string;
    format: MatchFormat;
    price_per_player: number;
    organizer_id?: string | null;
    organizer_name?: string | null;
    organizer_rating?: string | null;
  } | null;
}

export interface ReservationRecord {
  id: string;
  pitch_id: string;
  user_id: string;
  reservation_date: string;
  start_hour: number;
  duration_hours: number;
  player_count: number;
  status: 'confirmed' | 'cancelled';
  notes: string | null;
  created_at: string;
  pitches?: {
    id: string;
    name: string;
    district: string;
    price_per_hour: number;
  } | null;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}
