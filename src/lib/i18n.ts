import type { Lang } from './types';

export interface MegaMenuMatches {
  links: { title: string; desc: string; href: string }[];
  featuredLabel: string;
  featuredTitle: string;
  featuredMeta: string;
}

export interface MegaMenuPitches {
  districts: { title: string; desc: string }[];
  infoTitle: string;
  infoDesc: string;
}

export interface TranslationDict {
  nav_matches: string;
  nav_pitches: string;
  nav_guide: string;
  lang_label: string;
  cta_create: string;
  cta_create_match: string;
  cta_find: string;
  pill_left: string;
  pill_right: string;
  hero_eyebrow: string;
  hero_title_1: string;
  hero_title_2: string;
  hero_subtitle: string;
  metric_players: string;
  metric_players_desc: string;
  metric_filled: string;
  metric_filled_desc: string;
  metric_time: string;
  metric_time_desc: string;
  metric_show: string;
  metric_show_desc: string;
  unit_min: string;
  matches_kicker: string;
  matches_title_1: string;
  matches_title_2: string;
  matches_subtitle: string;
  fmt_all: string;
  urgent_only: string;
  urgent_tag: string;
  today: string;
  tomorrow: string;
  price_unit: string;
  role_gk: string;
  role_def: string;
  role_fwd: string;
  role_player: string;
  details_btn: string;
  join_btn: string;
  roster_full: string;
  ready_suffix: string;
  org_lbl: string;
  how_kicker: string;
  how_title_1: string;
  how_title_2: string;
  step1_title: string;
  step1_desc: string;
  step2_title: string;
  step2_desc: string;
  step3_title: string;
  step3_desc: string;
  pitches_kicker: string;
  pitches_title_1: string;
  pitches_title_2: string;
  pitches_subtitle: string;
  per_hour: string;
  slots_avail: string;
  faq_kicker: string;
  faq_title_1: string;
  faq_title_2: string;
  footer_copy: string;
  field_select_pos: string;
  field_name: string;
  field_phone: string;
  field_venue: string;
  field_district: string;
  field_time: string;
  field_format: string;
  field_needed_pos: string;
  field_price: string;
  field_urgent_toggle: string;
  modal_create_title: string;
  btn_cancel: string;
  btn_confirm_join: string;
  btn_publish: string;
  state_loading: string;
  state_success: string;
  state_error: string;
  empty_matches: string;
  empty_pitches: string;
  mega: {
    matches: MegaMenuMatches;
    pitches: MegaMenuPitches;
  };
  faqs: { q: string; a: string }[];
}

export const I18N: Record<Lang, TranslationDict> = {
  az: {
    nav_matches: 'Oyunlar',
    nav_pitches: 'Meydançalar',
    nav_guide: 'Bələdçi',
    lang_label: 'Dil',
    cta_create: 'Yarat',
    cta_create_match: 'Oyun yarat',
    cta_find: 'Oyunçu tap',
    pill_left: 'Gənclik Arena · 1 Qapıçı',
    pill_right: 'Ağ Şəhər · 21:00 · 7v7',
    hero_eyebrow: 'Bakı · Bu axşam 14 aktiv oyun',
    hero_title_1: 'Bu axşam oyuna 1 nəfər çatmır?',
    hero_title_2: 'dəqiqələr içində tap.',
    hero_subtitle:
      'Son dəqiqə ləğvlərinə görə mini-futbol oyunun yarımçıq qalmasın. Bakıdakı açıq oyunları gör, boş mövqeni saniyələr içində doldur.',
    metric_players: 'Aktiv Oyunçu',
    metric_players_desc: 'Bakı üzrə təsdiqlənmiş oyunçular',
    metric_filled: 'Bu gün dolan oyun',
    metric_filled_desc: 'Tam heyətlə vaxtında başlayan',
    metric_time: 'Orta tapma müddəti',
    metric_time_desc: 'Elan paylaşıldıqdan ilk qoşulmaya',
    metric_show: 'Oyuna gəlmə nisbəti',
    metric_show_desc: 'Reytinqli və etibarlı icma',
    unit_min: 'dəq',
    matches_kicker: 'Canlı Elanlar',
    matches_title_1: 'Bakıda',
    matches_title_2: 'açıq oyunlar',
    matches_subtitle:
      'Detalları görmək üçün kartın üzərinə gəlin (və ya klikləyin), boş yerləri yoxlayın və kadroya qoşulun.',
    fmt_all: 'Hamısı',
    urgent_only: 'Yalnız təcili',
    urgent_tag: 'Təcili',
    today: 'Bu gün',
    tomorrow: 'Sabah',
    price_unit: 'AZN / nəfər',
    role_gk: 'Qapıçı',
    role_def: 'Müdafiəçi',
    role_fwd: 'Hücumçu',
    role_player: 'Oyunçu',
    details_btn: 'Ətraflı',
    join_btn: 'Kadroya qoşul',
    roster_full: 'Heyət doludur',
    ready_suffix: 'oyunçu hazırdır',
    org_lbl: 'Təşkilatçı',
    how_kicker: 'Bələdçi',
    how_title_1: 'Necə',
    how_title_2: 'işləyir?',
    step1_title: 'Oyun seç və ya + Yarat',
    step1_desc:
      'Format, rayon və çatışmayan mövqeyə görə filtrlə. Öz oyunun üçün 30 saniyədə təcili elan yarat.',
    step2_title: 'Mövqeni təsdiqlə',
    step2_desc:
      'Qapıçı, müdafiəçi və ya hücumçu rolunu seç. Təşkilatçı dərhal bildiriş alır və yerin rezerv olunur.',
    step3_title: 'Meydançaya çıx',
    step3_desc:
      'Ödənişi meydançada paylaş, oyundan sonra kapitan və oyunçu etibarlılıq reytinqini qiymətləndir.',
    pitches_kicker: 'Meydançalar',
    pitches_title_1: 'Bakının seçilmiş',
    pitches_title_2: 'mini-futbol arenaları',
    pitches_subtitle:
      'Kursoru istənilən meydança sətrinin üzərinə gətirərək taktiki meydança sxemi, işıqlandırma və saatlıq qiymət önizləməsinə baxın.',
    per_hour: 'AZN / saat',
    slots_avail: 'boş saat bu axşam',
    faq_kicker: 'Qaydalar və FAQ',
    faq_title_1: 'Tez-tez verilən',
    faq_title_2: 'suallar',
    footer_copy: '© 2026 SoccerFinder Bakı. Bütün hüquqlar qorunur.',
    field_select_pos: 'Mövqe seç',
    field_name: 'Ad və soyad',
    field_phone: 'Telefon',
    field_venue: 'Meydança',
    field_district: 'Rayon',
    field_time: 'Saat',
    field_format: 'Format',
    field_needed_pos: 'Mövqe',
    field_price: 'AZN',
    field_urgent_toggle: 'Təcili oyunçu lazımdır',
    modal_create_title: 'Yeni mini-futbol oyunu yarat',
    btn_cancel: 'Ləğv et',
    btn_confirm_join: 'Qoşulmanı təsdiqlə',
    btn_publish: 'Oyunu yarat',
    state_loading: 'Göndərilir...',
    state_success: 'Uğurla təsdiqləndi',
    state_error: 'Xəta: Zəhmət olmasa bütün vacib sahələri düzgün doldurun.',
    empty_matches: 'Bu filtrə uyğun aktiv oyun tapılmadı.',
    empty_pitches: 'Hazırda siyahıda meydança yoxdur.',
    mega: {
      matches: {
        links: [
          { title: 'Bu axşamkı oyunlar', desc: 'Yaxın 3 saatda başlayan açıq oyunlar', href: '#oyunlar' },
          { title: 'Təcili qapıçı', desc: 'Qapıçı bazarı — qapıçı tap və ya qeydiyyatdan keç', href: '/qapicilar' },
          { title: '5v5 / 6v6 / 7v7', desc: 'Formatına görə oyunları filtrlə', href: '#oyunlar' },
          { title: 'Meydança rezervasiyası', desc: 'Boş saatları canlı gör və rezerv et', href: '/rezervasiya' },
        ],
        featuredLabel: 'Seçilmiş canlı oyun',
        featuredTitle: 'Gənclik Arena · 6v6',
        featuredMeta: 'Bu gün 21:00 · 1 Qapıçı · 12 AZN',
      },
      pitches: {
        districts: [
          { title: 'Nərimanov & Gənclik', desc: '6 aktiv qapalı və açıq meydança' },
          { title: 'Yasamal & Elmlər', desc: '5 LED işıqlandırmalı arena' },
          { title: 'Xətai & Ağ Şəhər', desc: '4 FIFA Pro 4G süni ot meydançası' },
          { title: 'Səbail & Bayıl', desc: '3 dənizkənarı axşam meydançası' },
        ],
        infoTitle: 'Təsdiqlənmiş arenalar',
        infoDesc: 'Bütün meydançalar örtük keyfiyyəti, işıqlandırma və duş/parkinq məlumatları ilə siyahılanır.',
      },
    },
    faqs: [
      {
        q: 'Oyuna gəlməmə (no-show) qaydası necə işləyir?',
        a: 'Təsdiqlənmiş oyuna xəbərdarlıq etmədən gəlməyən oyunçuların etibarlılıq balı azalır və təkrarlandıqda hesab müvəqqəti məhdudlaşdırılır.',
      },
      {
        q: 'Meydança ödənişi necə bölünür?',
        a: 'Hər elanda 1 nəfər üçün dəqiq məbləğ (AZN) göstərilir. Ödəniş meydançada komanda kapitanına nağd və ya kartla verilir.',
      },
      {
        q: 'Oyun səviyyələri necə müəyyən edilir?',
        a: 'Hər oyun "Həvəskar", "Orta" və ya "Yüksək temp" kimi işarələnir ki, hər kəs öz tempinə uyğun oyuna qoşulsun.',
      },
      {
        q: 'Oyun ləğv olunsa nə baş verir?',
        a: 'Təşkilatçı oyunu ləğv edərsə, qoşulan bütün oyunçulara dərhal bildiriş gedir və heç bir ödəniş tutulmur.',
      },
    ],
  },
  en: {
    nav_matches: 'Matches',
    nav_pitches: 'Pitches',
    nav_guide: 'Guide',
    lang_label: 'Language',
    cta_create: 'Create',
    cta_create_match: 'Create Match',
    cta_find: 'Find Player',
    pill_left: 'Ganjlik Arena · 1 Goalkeeper',
    pill_right: 'White City · 21:00 · 7v7',
    hero_eyebrow: 'Baku · 14 active matches tonight',
    hero_title_1: 'Short 1 player for tonight?',
    hero_title_2: 'find them in minutes.',
    hero_subtitle:
      'Never cancel a mini-football game over last-minute dropouts. Browse open Baku matches and fill missing spots in seconds.',
    metric_players: 'Active Players',
    metric_players_desc: 'Verified players across Baku',
    metric_filled: 'Filled Today',
    metric_filled_desc: 'Kicking off on time with full squads',
    metric_time: 'Avg. Fill Time',
    metric_time_desc: 'From posting to first player join',
    metric_show: 'Show-up Rate',
    metric_show_desc: 'Rated and reliable community',
    unit_min: 'min',
    matches_kicker: 'Live Listings',
    matches_title_1: 'Open matches',
    matches_title_2: 'in Baku',
    matches_subtitle:
      'Hover (or click) any match card to reveal full details, check open spots, and join the squad.',
    fmt_all: 'All',
    urgent_only: 'Urgent only',
    urgent_tag: 'Urgent',
    today: 'Today',
    tomorrow: 'Tomorrow',
    price_unit: 'AZN / player',
    role_gk: 'Goalkeeper',
    role_def: 'Defender',
    role_fwd: 'Forward',
    role_player: 'Player',
    details_btn: 'Details',
    join_btn: 'Join Squad',
    roster_full: 'Squad Full',
    ready_suffix: 'players ready',
    org_lbl: 'Organizer',
    how_kicker: 'Guide',
    how_title_1: 'How it',
    how_title_2: 'works',
    step1_title: 'Pick a match or + Create',
    step1_desc:
      'Filter by format, district, and missing role. Create an urgent listing for your squad in 30 seconds.',
    step2_title: 'Confirm your position',
    step2_desc:
      'Select Goalkeeper, Defender, or Forward. The organizer is notified instantly and your spot is locked.',
    step3_title: 'Step on the pitch',
    step3_desc:
      'Split the pitch fee on site and rate captain and player reliability after the final whistle.',
    pitches_kicker: 'Pitches',
    pitches_title_1: 'Top curated',
    pitches_title_2: 'Baku arenas',
    pitches_subtitle:
      'Hover any pitch row to reveal a tactical pitch mockup, floodlight specs, and hourly rate.',
    per_hour: 'AZN / hr',
    slots_avail: 'open slots tonight',
    faq_kicker: 'Rules & FAQ',
    faq_title_1: 'Frequently asked',
    faq_title_2: 'questions',
    footer_copy: '© 2026 SoccerFinder Baku. All rights reserved.',
    field_select_pos: 'Select Position',
    field_name: 'Full Name',
    field_phone: 'Phone',
    field_venue: 'Pitch / Arena',
    field_district: 'District',
    field_time: 'Time',
    field_format: 'Format',
    field_needed_pos: 'Role',
    field_price: 'AZN',
    field_urgent_toggle: 'Urgent player needed',
    modal_create_title: 'Create a new mini-football match',
    btn_cancel: 'Cancel',
    btn_confirm_join: 'Confirm Join',
    btn_publish: 'Create Match',
    state_loading: 'Submitting...',
    state_success: 'Confirmed Successfully',
    state_error: 'Error: Please fill in all required fields accurately.',
    empty_matches: 'No active matches match this filter.',
    empty_pitches: 'No pitches listed right now.',
    mega: {
      matches: {
        links: [
          { title: "Tonight's Matches", desc: 'Open games kicking off within 3 hours', href: '#oyunlar' },
          { title: 'Urgent Goalkeeper', desc: 'Goalkeeper market — find or register as GK', href: '/qapicilar' },
          { title: '5v5 / 6v6 / 7v7', desc: 'Filter matches by pitch format', href: '#oyunlar' },
          { title: 'Pitch Reservations', desc: 'View live open slots and reserve online', href: '/rezervasiya' },
        ],
        featuredLabel: 'Featured Live Match',
        featuredTitle: 'Ganjlik Arena · 6v6',
        featuredMeta: 'Today 21:00 · 1 Goalkeeper · 12 AZN',
      },
      pitches: {
        districts: [
          { title: 'Narimanov & Ganjlik', desc: '6 active indoor & outdoor pitches' },
          { title: 'Yasamal & Elmlar', desc: '5 LED-lit evening arenas' },
          { title: 'Khatai & White City', desc: '4 FIFA Pro 4G artificial turf pitches' },
          { title: 'Sabail & Bayil', desc: '3 seaside mini-football arenas' },
        ],
        infoTitle: 'Verified Pitch Specs',
        infoDesc: 'Every venue includes verified turf rating, floodlight info, and shower/parking details.',
      },
    },
    faqs: [
      {
        q: 'How does the no-show policy work?',
        a: 'Players who miss a confirmed match without notice receive a reliability penalty; repeated no-shows lead to temporary suspension.',
      },
      {
        q: 'How is the pitch fee split?',
        a: 'Every listing shows the exact per-player fee in AZN. You pay the captain on site via cash or card.',
      },
      {
        q: 'How are skill levels tagged?',
        a: 'Each match is labeled Casual, Intermediate, or High Tempo so everyone plays at the right pace.',
      },
      {
        q: 'What happens if a match is canceled?',
        a: 'All joined players are notified immediately and no fee is charged.',
      },
    ],
  },
  ru: {
    nav_matches: 'Матчи',
    nav_pitches: 'Поля',
    nav_guide: 'Гид',
    lang_label: 'Язык',
    cta_create: 'Создать',
    cta_create_match: 'Создать матч',
    cta_find: 'Найти игрока',
    pill_left: 'Ganjlik Arena · 1 Вратарь',
    pill_right: 'Белый Город · 21:00 · 7v7',
    hero_eyebrow: 'Баку · Сегодня вечером 14 активных матчей',
    hero_title_1: 'Не хватает 1 игрока на матч?',
    hero_title_2: 'найди за минуты.',
    hero_subtitle:
      'Не отменяйте мини-футбол из-за нехватки игроков. Смотрите открытые матчи в Баку и закрывайте позиции за секунды.',
    metric_players: 'Активных игроков',
    metric_players_desc: 'Проверенные любители по всему Баку',
    metric_filled: 'Собрано сегодня',
    metric_filled_desc: 'Матчи, начавшиеся вовремя',
    metric_time: 'Среднее время',
    metric_time_desc: 'От публикации до первого отклика',
    metric_show: 'Явка на матчи',
    metric_show_desc: 'Надёжное сообщество с рейтингом',
    unit_min: 'мин',
    matches_kicker: 'Живые объявления',
    matches_title_1: 'Открытые матчи',
    matches_title_2: 'в Баку',
    matches_subtitle:
      'Наведите курсор (или нажмите) на карточку, чтобы раскрыть детали и присоединиться к составу.',
    fmt_all: 'Все',
    urgent_only: 'Только срочные',
    urgent_tag: 'Срочно',
    today: 'Сегодня',
    tomorrow: 'Завтра',
    price_unit: 'AZN / чел',
    role_gk: 'Вратарь',
    role_def: 'Защитник',
    role_fwd: 'Нападающий',
    role_player: 'Игрок',
    details_btn: 'Подробнее',
    join_btn: 'Вступить в состав',
    roster_full: 'Состав собран',
    ready_suffix: 'игроков готовы',
    org_lbl: 'Организатор',
    how_kicker: 'Гид',
    how_title_1: 'Как это',
    how_title_2: 'работает?',
    step1_title: 'Выберите матч или + Создать',
    step1_desc:
      'Фильтруйте по формату, району и позиции. Создайте срочный запрос за 30 секунд.',
    step2_title: 'Подтвердите позицию',
    step2_desc:
      'Выберите роль вратаря, защитника или нападающего. Организатор сразу получит уведомление.',
    step3_title: 'Выходите на поле',
    step3_desc:
      'Оплатите свою долю на месте и оцените надёжность команды после игры.',
    pitches_kicker: 'Поля',
    pitches_title_1: 'Лучшие мини-футбольные',
    pitches_title_2: 'арены Баку',
    pitches_subtitle:
      'Наведите курсор на строку поля, чтобы увидеть тактическую схему, освещение и цену за час.',
    per_hour: 'AZN / час',
    slots_avail: 'свободных слота вечером',
    faq_kicker: 'Правила и FAQ',
    faq_title_1: 'Часто задаваемые',
    faq_title_2: 'вопросы',
    footer_copy: '© 2026 SoccerFinder Баку. Все права защищены.',
    field_select_pos: 'Выберите позицию',
    field_name: 'Имя и фамилия',
    field_phone: 'Телефон',
    field_venue: 'Поле / Арена',
    field_district: 'Район',
    field_time: 'Время',
    field_format: 'Формат',
    field_needed_pos: 'Позиция',
    field_price: 'AZN',
    field_urgent_toggle: 'Срочно нужен игрок',
    modal_create_title: 'Создать новый мини-футбольный матч',
    btn_cancel: 'Отмена',
    btn_confirm_join: 'Подтвердить участие',
    btn_publish: 'Создать матч',
    state_loading: 'Отправка...',
    state_success: 'Успешно подтверждено',
    state_error: 'Ошибка: Пожалуйста, заполните все обязательные поля.',
    empty_matches: 'По этому фильтру активные матчи не найдены.',
    empty_pitches: 'Список полей пока пуст.',
    mega: {
      matches: {
        links: [
          { title: 'Матчи сегодня вечером', desc: 'Игры в ближайшие 3 часа', href: '#oyunlar' },
          { title: 'Срочно нужен вратарь', desc: 'Рынок вратарей — найти или зарегистрироваться', href: '/qapicilar' },
          { title: '5v5 / 6v6 / 7v7', desc: 'Фильтр по формату поля', href: '#oyunlar' },
          { title: 'Бронирование полей', desc: 'Свободные слоты и онлайн-бронь', href: '/rezervasiya' },
        ],
        featuredLabel: 'Рекомендуемый матч',
        featuredTitle: 'Ganjlik Arena · 6v6',
        featuredMeta: 'Сегодня 21:00 · 1 Вратарь · 12 AZN',
      },
      pitches: {
        districts: [
          { title: 'Нариманов и Гянджлик', desc: '6 крытых и открытых полей' },
          { title: 'Ясамал и Эльмляр', desc: '5 арен с LED-освещением' },
          { title: 'Хатаи и Белый Город', desc: '4 поля с газоном FIFA Pro 4G' },
          { title: 'Сабаил и Баил', desc: '3 приморские арены' },
        ],
        infoTitle: 'Проверенные поля',
        infoDesc: 'Каждое поле имеет актуальные данные о покрытии, освещении и парковке.',
      },
    },
    faqs: [
      {
        q: 'Как работает правило неявки (no-show)?',
        a: 'Неявка без предупреждения снижает рейтинг надёжности; повторные нарушения ведут к временной блокировке.',
      },
      {
        q: 'Как делится оплата за поле?',
        a: 'В каждом объявлении указана точная сумма в AZN за игрока. Оплата передаётся капитану на месте.',
      },
      {
        q: 'Как определяются уровни игры?',
        a: 'Матчи помечены как Любительский, Средний или Высокий темп для комфортного подбора.',
      },
      {
        q: 'Что если матч отменят?',
        a: 'Все участники мгновенно получают уведомление, плата не взимается.',
      },
    ],
  },
};

export function roleLabel(lang: Lang, role: 'gk' | 'def' | 'fwd' | 'player'): string {
  const dict = I18N[lang];
  if (role === 'gk') return dict.role_gk;
  if (role === 'def') return dict.role_def;
  if (role === 'fwd') return dict.role_fwd;
  return dict.role_player;
}
