import type { MatchFormat } from './types';

export type AdminUserStatus = 'active' | 'suspended';
export type AdminSkillLevel = 'amateur' | 'intermediate' | 'pro';
export type AdminMatchStatus = 'open' | 'full' | 'cancelled' | 'completed' | 'hidden';
export type AdminRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';
export type AdminGkStatus = 'active' | 'review' | 'hidden';

export interface AdminUser {
  id: string;
  fullName: string;
  phone: string;
  district: string;
  skillLevel: AdminSkillLevel;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  avgRating: number;
  ratingsCount: number;
  reliabilityScore: number;
  createdAt: string;
  status: AdminUserStatus;
  matchesOrganized: number;
  requestsSent: number;
  gkListingsCount: number;
  suspendReason?: string;
}

export interface AdminMatch {
  id: string;
  venue: string;
  district: string;
  matchDate: string; // YYYY-MM-DD Baku
  startTime: string; // 24h HH:mm
  format: MatchFormat;
  requiredSkillLevel?: 'amateur' | 'intermediate' | 'professional';
  organizerId: string;
  organizerName: string;
  organizerRating: number;
  filledPlayers: number;
  maxPlayers: number;
  pricePerPlayer: number;
  urgent: boolean;
  status: AdminMatchStatus;
  requiredRoles: Array<'gk' | 'def' | 'fwd' | 'player'>;
  amenities: string[];
  createdAt: string;
  requestsCount: number;
  moderationReason?: string;
}

export interface AdminJoinRequest {
  id: string;
  matchId: string;
  matchVenue: string;
  matchDateTime: string;
  applicantId: string;
  applicantName: string;
  applicantPhone: string;
  role: 'gk' | 'def' | 'fwd' | 'player';
  status: AdminRequestStatus;
  createdAt: string;
  moderationReason?: string;
}

export interface AdminPitch {
  id: string;
  name: string;
  district: string;
  address: string;
  turf: string;
  lighting: string;
  pricePerHour: number;
  openHour: string;
  closeHour: string;
  rating: number;
  isActive: boolean;
  amenities: string[];
  imageUrl: string;
  previewVariant: 'indoor' | 'premium' | 'dome' | 'seaside' | 'outdoor';
  statusReason?: string;
}

export interface AdminGoalkeeperListing {
  id: string;
  userId: string;
  displayName: string;
  district: string;
  pricePerMatch: number;
  availableTimes: string;
  rating: number;
  experience: string;
  phone: string;
  status: AdminGkStatus;
  createdAt: string;
  moderationReason?: string;
}

export interface AdminRatingRecord {
  id: string;
  targetUserId: string;
  targetUserName: string;
  reviewerUserId: string;
  reviewerUserName: string;
  stars: number;
  comment: string;
  createdAt: string;
  isHidden: boolean;
  hideReason?: string;
}

export interface AdminNotificationLog {
  id: string;
  audience: string;
  title: string;
  message: string;
  link: string;
  sentCount: number;
  failedCount: number;
  status: 'sent' | 'partial' | 'failed';
  createdAt: string;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  module: 'users' | 'matches' | 'requests' | 'pitches' | 'goalkeepers' | 'ratings' | 'notifications' | 'settings';
  action: string;
  resourceId: string;
  resourceLabel: string;
  reason: string;
  changedFields: Array<{ field: string; before: string; after: string }>;
}

export const MOCK_ADMIN_USERS: AdminUser[] = [
  {
    id: 'USR-1042',
    fullName: 'Rəşad Əliyev',
    phone: '+994 50 412 88 91',
    district: 'Nərimanov',
    skillLevel: 'pro',
    position: 'MID',
    avgRating: 4.9,
    ratingsCount: 28,
    reliabilityScore: 98,
    createdAt: '2026-10-14 18:20',
    status: 'active',
    matchesOrganized: 19,
    requestsSent: 12,
    gkListingsCount: 0,
  },
  {
    id: 'USR-1041',
    fullName: 'Tural Məmmədov',
    phone: '+994 55 319 44 10',
    district: 'Xətai',
    skillLevel: 'intermediate',
    position: 'FWD',
    avgRating: 5.0,
    ratingsCount: 16,
    reliabilityScore: 99,
    createdAt: '2026-11-02 14:05',
    status: 'active',
    matchesOrganized: 14,
    requestsSent: 9,
    gkListingsCount: 0,
  },
  {
    id: 'USR-1039',
    fullName: 'Kamran Həsənov',
    phone: '+994 70 611 23 09',
    district: 'Nərimanov',
    skillLevel: 'intermediate',
    position: 'DEF',
    avgRating: 4.8,
    ratingsCount: 21,
    reliabilityScore: 95,
    createdAt: '2026-11-18 09:42',
    status: 'active',
    matchesOrganized: 11,
    requestsSent: 17,
    gkListingsCount: 0,
  },
  {
    id: 'USR-1035',
    fullName: 'Elvin Qasımov',
    phone: '+994 51 890 12 44',
    district: 'Yasamal',
    skillLevel: 'pro',
    position: 'GK',
    avgRating: 4.9,
    ratingsCount: 34,
    reliabilityScore: 97,
    createdAt: '2026-11-25 21:15',
    status: 'active',
    matchesOrganized: 3,
    requestsSent: 24,
    gkListingsCount: 1,
  },
  {
    id: 'USR-1028',
    fullName: 'Orxan Səfərov',
    phone: '+994 50 773 51 02',
    district: 'Yasamal',
    skillLevel: 'amateur',
    position: 'FWD',
    avgRating: 3.4,
    ratingsCount: 9,
    reliabilityScore: 71,
    createdAt: '2026-12-03 16:30',
    status: 'suspended',
    matchesOrganized: 2,
    requestsSent: 11,
    gkListingsCount: 0,
    suspendReason: 'Ardıcıl 3 oyuna xəbərdarlıqsız gəlməmə şikayəti.',
  },
  {
    id: 'USR-1022',
    fullName: 'Fərid Quliyev',
    phone: '+994 77 204 67 88',
    district: 'Səbail',
    skillLevel: 'intermediate',
    position: 'GK',
    avgRating: 4.7,
    ratingsCount: 15,
    reliabilityScore: 93,
    createdAt: '2026-12-11 11:08',
    status: 'active',
    matchesOrganized: 6,
    requestsSent: 8,
    gkListingsCount: 1,
  },
  {
    id: 'USR-1019',
    fullName: 'Nicat Babayev',
    phone: '+994 55 908 31 55',
    district: 'Nəsimi',
    skillLevel: 'amateur',
    position: 'DEF',
    avgRating: 4.6,
    ratingsCount: 7,
    reliabilityScore: 90,
    createdAt: '2026-12-19 20:11',
    status: 'active',
    matchesOrganized: 4,
    requestsSent: 5,
    gkListingsCount: 0,
  },
];

export const MOCK_ADMIN_MATCHES: AdminMatch[] = [
  {
    id: 'MAT-2081',
    venue: 'Gənclik Arena',
    district: 'Nərimanov',
    matchDate: '2026-12-22',
    startTime: '21:00',
    format: '6v6',
    organizerId: 'USR-1042',
    organizerName: 'Rəşad Əliyev',
    organizerRating: 4.9,
    filledPlayers: 11,
    maxPlayers: 12,
    pricePerPlayer: 12,
    urgent: true,
    status: 'open',
    requiredRoles: ['gk'],
    amenities: ['Qapalı 4G', 'Duş', 'Parking'],
    createdAt: '2026-12-22 14:10',
    requestsCount: 5,
  },
  {
    id: 'MAT-2080',
    venue: 'Ağ Şəhər Turf Club',
    district: 'Xətai',
    matchDate: '2026-12-22',
    startTime: '22:00',
    format: '7v7',
    organizerId: 'USR-1041',
    organizerName: 'Tural Məmmədov',
    organizerRating: 5.0,
    filledPlayers: 12,
    maxPlayers: 14,
    pricePerPlayer: 14,
    urgent: true,
    status: 'open',
    requiredRoles: ['player', 'def'],
    amenities: ['5G Premium', 'LED Pro', 'Parking'],
    createdAt: '2026-12-22 13:45',
    requestsCount: 7,
  },
  {
    id: 'MAT-2079',
    venue: 'Nərimanov Dome',
    district: 'Nərimanov',
    matchDate: '2026-12-22',
    startTime: '20:30',
    format: '5v5',
    organizerId: 'USR-1039',
    organizerName: 'Kamran Həsənov',
    organizerRating: 4.8,
    filledPlayers: 10,
    maxPlayers: 10,
    pricePerPlayer: 10,
    urgent: false,
    status: 'full',
    requiredRoles: ['def'],
    amenities: ['Qapalı Dome', 'Duş'],
    createdAt: '2026-12-21 19:20',
    requestsCount: 4,
  },
  {
    id: 'MAT-2076',
    venue: 'Bayıl Seaside Arena',
    district: 'Səbail',
    matchDate: '2026-12-23',
    startTime: '19:30',
    format: '7v7',
    organizerId: 'USR-1022',
    organizerName: 'Fərid Quliyev',
    organizerRating: 4.9,
    filledPlayers: 13,
    maxPlayers: 14,
    pricePerPlayer: 13,
    urgent: false,
    status: 'open',
    requiredRoles: ['gk'],
    amenities: ['Dənizkənarı', 'Duş', 'Parking'],
    createdAt: '2026-12-21 15:02',
    requestsCount: 3,
  },
  {
    id: 'MAT-2072',
    venue: 'Yasamal Pro Pitch',
    district: 'Yasamal',
    matchDate: '2026-12-21',
    startTime: '23:00',
    format: '6v6',
    organizerId: 'USR-1028',
    organizerName: 'Orxan Səfərov',
    organizerRating: 3.4,
    filledPlayers: 6,
    maxPlayers: 12,
    pricePerPlayer: 11,
    urgent: false,
    status: 'cancelled',
    requiredRoles: ['fwd'],
    amenities: ['Açıq 4G', 'LED 1000L'],
    createdAt: '2026-12-20 17:40',
    requestsCount: 2,
    moderationReason: 'Təşkilatçı hesabı dayandırıldığı üçün oyun ləğv edildi.',
  },
  {
    id: 'MAT-2068',
    venue: 'Elmlər Mini-Stadium',
    district: 'Yasamal',
    matchDate: '2026-12-20',
    startTime: '20:00',
    format: '5v5',
    organizerId: 'USR-1019',
    organizerName: 'Nicat Babayev',
    organizerRating: 4.6,
    filledPlayers: 10,
    maxPlayers: 10,
    pricePerPlayer: 9,
    urgent: false,
    status: 'completed',
    requiredRoles: ['player'],
    amenities: ['Qapalı 4G', 'Parking'],
    createdAt: '2026-12-19 11:30',
    requestsCount: 6,
  },
];

export const MOCK_ADMIN_REQUESTS: AdminJoinRequest[] = [
  {
    id: 'REQ-8841',
    matchId: 'MAT-2081',
    matchVenue: 'Gənclik Arena',
    matchDateTime: '2026-12-22 · 21:00',
    applicantId: 'USR-1035',
    applicantName: 'Elvin Qasımov',
    applicantPhone: '+994 51 890 12 44',
    role: 'gk',
    status: 'pending',
    createdAt: '2026-12-22 18:40',
  },
  {
    id: 'REQ-8840',
    matchId: 'MAT-2080',
    matchVenue: 'Ağ Şəhər Turf Club',
    matchDateTime: '2026-12-22 · 22:00',
    applicantId: 'USR-1019',
    applicantName: 'Nicat Babayev',
    applicantPhone: '+994 55 908 31 55',
    role: 'def',
    status: 'pending',
    createdAt: '2026-12-22 18:15',
  },
  {
    id: 'REQ-8837',
    matchId: 'MAT-2079',
    matchVenue: 'Nərimanov Dome',
    matchDateTime: '2026-12-22 · 20:30',
    applicantId: 'USR-1041',
    applicantName: 'Tural Məmmədov',
    applicantPhone: '+994 55 319 44 10',
    role: 'fwd',
    status: 'accepted',
    createdAt: '2026-12-22 15:10',
  },
  {
    id: 'REQ-8832',
    matchId: 'MAT-2076',
    matchVenue: 'Bayıl Seaside Arena',
    matchDateTime: '2026-12-23 · 19:30',
    applicantId: 'USR-1028',
    applicantName: 'Orxan Səfərov',
    applicantPhone: '+994 50 773 51 02',
    role: 'player',
    status: 'rejected',
    createdAt: '2026-12-21 22:04',
  },
  {
    id: 'REQ-8829',
    matchId: 'MAT-2081',
    matchVenue: 'Gənclik Arena',
    matchDateTime: '2026-12-22 · 21:00',
    applicantId: 'USR-1022',
    applicantName: 'Fərid Quliyev',
    applicantPhone: '+994 77 204 67 88',
    role: 'gk',
    status: 'pending',
    createdAt: '2026-12-22 19:02',
  },
];

export const MOCK_ADMIN_PITCHES: AdminPitch[] = [
  {
    id: 'PIT-301',
    name: 'Gənclik Arena',
    district: 'Nərimanov',
    address: 'Fətəli xan Xoyski pr. 85',
    turf: '4G FIFA Pro',
    lighting: 'LED 1200 Lux',
    pricePerHour: 95,
    openHour: '09:00',
    closeHour: '24:00',
    rating: 4.9,
    isActive: true,
    amenities: ['Qapalı 4G', 'Duş', 'Parking', 'Paltardəyişmə'],
    imageUrl: '',
    previewVariant: 'indoor',
  },
  {
    id: 'PIT-302',
    name: 'Ağ Şəhər Turf Club',
    district: 'Xətai',
    address: 'Xəqani Rüstəmov küç. 14',
    turf: '5G Premium',
    lighting: 'LED Pro 1500 Lux',
    pricePerHour: 120,
    openHour: '08:00',
    closeHour: '24:00',
    rating: 5.0,
    isActive: true,
    amenities: ['5G Premium', 'LED Pro', 'Parking', 'Kafe'],
    imageUrl: '',
    previewVariant: 'premium',
  },
  {
    id: 'PIT-303',
    name: 'Nərimanov Dome',
    district: 'Nərimanov',
    address: 'Təbriz küç. 42',
    turf: 'Qapalı 4G',
    lighting: 'Qapalı LED',
    pricePerHour: 110,
    openHour: '09:00',
    closeHour: '23:00',
    rating: 4.8,
    isActive: true,
    amenities: ['Qapalı Dome', 'Duş', 'İstilik'],
    imageUrl: '',
    previewVariant: 'dome',
  },
  {
    id: 'PIT-304',
    name: 'Bayıl Seaside Arena',
    district: 'Səbail',
    address: 'Neftçilər pr. 112',
    turf: '4G Panorama',
    lighting: 'LED 1200 Lux',
    pricePerHour: 100,
    openHour: '10:00',
    closeHour: '24:00',
    rating: 4.9,
    isActive: true,
    amenities: ['Dənizkənarı', 'Duş', 'Parking'],
    imageUrl: '',
    previewVariant: 'seaside',
  },
  {
    id: 'PIT-305',
    name: 'Yasamal Pro Pitch',
    district: 'Yasamal',
    address: 'Şərifzadə küç. 190',
    turf: '4G Süni Ot',
    lighting: 'LED 1000 Lux',
    pricePerHour: 85,
    openHour: '09:00',
    closeHour: '24:00',
    rating: 4.7,
    isActive: false,
    amenities: ['Açıq 4G', 'LED 1000L'],
    imageUrl: '',
    previewVariant: 'outdoor',
    statusReason: 'Ot örtüyünün planlı yenilənməsi (25 dekabra qədər).',
  },
];

export const MOCK_ADMIN_GOALKEEPERS: AdminGoalkeeperListing[] = [
  {
    id: 'GK-412',
    userId: 'USR-1035',
    displayName: 'Elvin Qasımov',
    district: 'Yasamal',
    pricePerMatch: 15,
    availableTimes: '19:00 - 23:30',
    rating: 4.9,
    experience: '6 il mini-futbol və həvəskar liqa təcrübəsi, əlcək və forma özündəndir.',
    phone: '+994 51 890 12 44',
    status: 'active',
    createdAt: '2026-12-10 15:22',
  },
  {
    id: 'GK-411',
    userId: 'USR-1022',
    displayName: 'Fərid Quliyev',
    district: 'Səbail',
    pricePerMatch: 18,
    availableTimes: '18:00 - 23:00',
    rating: 4.7,
    experience: 'Keçmiş gənclər akademiyası qapıçısı, 6v6 və 7v7 formatlarda aktiv.',
    phone: '+994 77 204 67 88',
    status: 'active',
    createdAt: '2026-12-14 11:05',
  },
  {
    id: 'GK-409',
    userId: 'USR-1048',
    displayName: 'Samir Nəcəfov',
    district: 'Xətai',
    pricePerMatch: 25,
    availableTimes: '20:00 - 24:00',
    rating: 4.1,
    experience: 'Həftəsonu və axşam oyunları üçün əlçatandır.',
    phone: '+994 50 555 01 99',
    status: 'review',
    createdAt: '2026-12-21 23:18',
    moderationReason: 'Qiymət və əlaqə məlumatı yoxlanılır.',
  },
  {
    id: 'GK-404',
    userId: 'USR-1052',
    displayName: 'Vüqar Kərimli',
    district: 'Nərimanov',
    pricePerMatch: 12,
    availableTimes: '17:00 - 21:00',
    rating: 3.2,
    experience: 'Həvəskar qapıçı.',
    phone: '+994 70 401 77 23',
    status: 'hidden',
    createdAt: '2026-12-05 10:12',
    moderationReason: 'Təkrarlanan spam elan səbəbindən gizlədilib.',
  },
];

export const MOCK_ADMIN_RATINGS: AdminRatingRecord[] = [
  {
    id: 'RAT-901',
    targetUserId: 'USR-1042',
    targetUserName: 'Rəşad Əliyev',
    reviewerUserId: 'USR-1041',
    reviewerUserName: 'Tural Məmmədov',
    stars: 5,
    comment: 'Oyunu vaxtında başlatdı, heyət balanslı idi, əla təşkilatçılıq.',
    createdAt: '2026-12-21 23:40',
    isHidden: false,
  },
  {
    id: 'RAT-900',
    targetUserId: 'USR-1035',
    targetUserName: 'Elvin Qasımov',
    reviewerUserId: 'USR-1039',
    reviewerUserName: 'Kamran Həsənov',
    stars: 5,
    comment: 'Son dəqiqə qapıçı kimi gəldi, çox etibarlı və səviyyəli oyun göstərdi.',
    createdAt: '2026-12-21 22:15',
    isHidden: false,
  },
  {
    id: 'RAT-896',
    targetUserId: 'USR-1028',
    targetUserName: 'Orxan Səfərov',
    reviewerUserId: 'USR-1019',
    reviewerUserName: 'Nicat Babayev',
    stars: 1,
    comment: 'Oyun başlamazdan 10 dəqiqə əvvəl xəbər vermədən ləğv etdi.',
    createdAt: '2026-12-20 20:55',
    isHidden: false,
  },
  {
    id: 'RAT-892',
    targetUserId: 'USR-1022',
    targetUserName: 'Fərid Quliyev',
    reviewerUserId: 'USR-1028',
    reviewerUserName: 'Orxan Səfərov',
    stars: 1,
    comment: '[Şikayət edilmiş uyğunsuz ifadə — moderasiya nəzarətində]',
    createdAt: '2026-12-19 19:30',
    isHidden: true,
    hideReason: 'Təhqiredici ifadə səbəbindən ictimai profil görünüşündən gizlədilib.',
  },
];

export const MOCK_NOTIFICATION_LOGS: AdminNotificationLog[] = [
  {
    id: 'NOT-512',
    audience: 'Nərimanov · Aktiv oyunçular (142 nəfər)',
    title: 'Axşam oyunları üçün xatırlatma',
    message: 'Bu axşam Gənclik Arena və Nərimanov Dome meydançalarında son yerlər açıqdır.',
    link: '/#oyunlar',
    sentCount: 142,
    failedCount: 0,
    status: 'sent',
    createdAt: '2026-12-22 16:00',
  },
  {
    id: 'NOT-509',
    audience: 'Orxan Səfərov (USR-1028)',
    title: 'Hesab statusu yeniləndi',
    message: 'Hesabınız ardıcıl ləğv şikayətlərinə görə müvəqqəti dayandırılıb.',
    link: '/profile',
    sentCount: 1,
    failedCount: 0,
    status: 'sent',
    createdAt: '2026-12-21 17:45',
  },
  {
    id: 'NOT-504',
    audience: 'Qapıçı elan sahibləri (18 nəfər)',
    title: 'Müsaitlik saatlarını yeniləyin',
    message: 'Həftəsonu oyunları üçün aktual saatlarınızı profilinizdə təsdiqləyin.',
    link: '/qapicilar',
    sentCount: 16,
    failedCount: 2,
    status: 'partial',
    createdAt: '2026-12-19 12:30',
  },
];

export const MOCK_AUDIT_LOGS: AdminAuditEntry[] = [
  {
    id: 'AUD-7041',
    timestamp: '2026-12-22 17:42',
    actor: 'admin@soccerfinder.az',
    module: 'pitches',
    action: 'STATUS_DEACTIVATE',
    resourceId: 'PIT-305',
    resourceLabel: 'Yasamal Pro Pitch',
    reason: 'Ot örtüyünün planlı yenilənməsi (25 dekabra qədər).',
    changedFields: [
      { field: 'is_active', before: 'true', after: 'false' },
    ],
  },
  {
    id: 'AUD-7039',
    timestamp: '2026-12-21 17:45',
    actor: 'admin@soccerfinder.az',
    module: 'users',
    action: 'USER_SUSPEND',
    resourceId: 'USR-1028',
    resourceLabel: 'Orxan Səfərov',
    reason: 'Ardıcıl 3 oyuna xəbərdarlıqsız gəlməmə şikayəti.',
    changedFields: [
      { field: 'account_status', before: 'active', after: 'suspended' },
    ],
  },
  {
    id: 'AUD-7038',
    timestamp: '2026-12-21 17:44',
    actor: 'admin@soccerfinder.az',
    module: 'matches',
    action: 'MATCH_CANCEL',
    resourceId: 'MAT-2072',
    resourceLabel: 'Yasamal Pro Pitch · 23:00',
    reason: 'Təşkilatçı hesabı dayandırıldığı üçün oyun ləğv edildi.',
    changedFields: [
      { field: 'status', before: 'open', after: 'cancelled' },
    ],
  },
  {
    id: 'AUD-7032',
    timestamp: '2026-12-19 19:35',
    actor: 'admin@soccerfinder.az',
    module: 'ratings',
    action: 'RATING_HIDE',
    resourceId: 'RAT-892',
    resourceLabel: 'Fərid Quliyev (1★)',
    reason: 'Təhqiredici ifadə səbəbindən ictimai profil görünüşündən gizlədilib.',
    changedFields: [
      { field: 'is_hidden', before: 'false', after: 'true' },
    ],
  },
  {
    id: 'AUD-7029',
    timestamp: '2026-12-18 14:12',
    actor: 'admin@soccerfinder.az',
    module: 'pitches',
    action: 'PITCH_PRICE_UPDATE',
    resourceId: 'PIT-302',
    resourceLabel: 'Ağ Şəhər Turf Club',
    reason: 'Meydança sahibi tərəfindən yenilənmiş qış tarif cədvəli.',
    changedFields: [
      { field: 'price_per_hour', before: '110 AZN', after: '120 AZN' },
    ],
  },
];

export const TREND_SERIES = {
  today: [
    { label: '09:00', users: 4, matches: 2 },
    { label: '12:00', users: 9, matches: 3 },
    { label: '15:00', users: 14, matches: 5 },
    { label: '18:00', users: 22, matches: 9 },
    { label: '21:00', users: 18, matches: 12 },
  ],
  d7: [
    { label: '16 Dek', users: 32, matches: 11 },
    { label: '17 Dek', users: 41, matches: 14 },
    { label: '18 Dek', users: 38, matches: 13 },
    { label: '19 Dek', users: 54, matches: 19 },
    { label: '20 Dek', users: 67, matches: 24 },
    { label: '21 Dek', users: 61, matches: 21 },
    { label: '22 Dek', users: 48, matches: 16 },
  ],
  d30: [
    { label: 'Həftə 1', users: 184, matches: 68 },
    { label: 'Həftə 2', users: 226, matches: 81 },
    { label: 'Həftə 3', users: 259, matches: 94 },
    { label: 'Həftə 4', users: 312, matches: 112 },
  ],
  custom: [
    { label: '10 Dek', users: 29, matches: 10 },
    { label: '13 Dek', users: 44, matches: 15 },
    { label: '16 Dek', users: 39, matches: 12 },
    { label: '19 Dek', users: 58, matches: 20 },
    { label: '22 Dek', users: 51, matches: 17 },
  ],
};
