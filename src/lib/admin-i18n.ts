import type { Lang } from './types';

export interface AdminDict {
  brandBadge: string;
  backToApp: string;
  logout: string;
  adminRole: string;
  searchPlaceholder: string;
  quickActions: string;
  previewStateLabel: string;
  states: {
    ready: string;
    loading: string;
    empty: string;
    error: string;
  };
  nav: {
    overview: string;
    users: string;
    matches: string;
    requests: string;
    pitches: string;
    reservations: string;
    goalkeepers: string;
    ratings: string;
    notifications: string;
    audit: string;
    settings: string;
  };
  common: {
    all: string;
    search: string;
    clearFilters: string;
    rowsPerPage: string;
    showing: string;
    of: string;
    prev: string;
    next: string;
    cancel: string;
    confirm: string;
    save: string;
    close: string;
    retry: string;
    details: string;
    edit: string;
    hide: string;
    restore: string;
    suspend: string;
    activate: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    reasonRequired: string;
    notifyUser: string;
    noRecords: string;
    noFilterMatches: string;
    errorTitle: string;
    errorDesc: string;
    bakuTimeNote: string;
    azn: string;
    perHour: string;
    perMatch: string;
    perPlayer: string;
    maskPhones: string;
    tableView: string;
    cardView: string;
    actionSuccess: string;
  };
  status: {
    active: string;
    suspended: string;
    open: string;
    full: string;
    cancelled: string;
    completed: string;
    hidden: string;
    pending: string;
    accepted: string;
    rejected: string;
    passive: string;
    review: string;
    sent: string;
    partial: string;
    failed: string;
  };
  skill: {
    amateur: string;
    intermediate: string;
    pro: string;
  };
  role: {
    gk: string;
    def: string;
    mid: string;
    fwd: string;
    player: string;
  };
  dateRanges: {
    today: string;
    d7: string;
    d30: string;
    custom: string;
  };
}

export const ADMIN_I18N: Record<Lang, AdminDict> = {
  az: {
    brandBadge: 'İdarəetmə',
    backToApp: 'Əsas tətbiqə qayıt',
    logout: 'Çıxış',
    adminRole: 'Baş İdarəçi',
    searchPlaceholder: 'İstifadəçi, oyun, meydança axtar...',
    quickActions: 'Sürətli keçidlər',
    previewStateLabel: 'UI vəziyyəti',
    states: {
      ready: 'Normal',
      loading: 'Yüklənir',
      empty: 'Boş',
      error: 'Xəta',
    },
    nav: {
      overview: 'Ümumi Baxış',
      users: 'İstifadəçilər',
      matches: 'Oyunlar',
      requests: 'Qoşulma Sorğuları',
      pitches: 'Meydançalar',
      reservations: 'Rezervasiyalar',
      goalkeepers: 'Qapıçı Elanları',
      ratings: 'Qiymətləndirmələr',
      notifications: 'Bildirişlər',
      audit: 'Audit Jurnalı',
      settings: 'Tənzimləmələr',
    },
    common: {
      all: 'Hamısı',
      search: 'Axtar',
      clearFilters: 'Filtrləri təmizlə',
      rowsPerPage: 'Sətir sayı',
      showing: 'Göstərilir',
      of: '/',
      prev: 'Əvvəlki',
      next: 'Növbəti',
      cancel: 'Ləğv et',
      confirm: 'Təsdiqlə',
      save: 'Yadda saxla',
      close: 'Bağla',
      retry: 'Yenidən yoxla',
      details: 'Ətraflı',
      edit: 'Redaktə et',
      hide: 'Gizlət',
      restore: 'Bərpa et',
      suspend: 'Dayandır',
      activate: 'Aktivləşdir',
      reasonLabel: 'Səbəb (Audit jurnalı üçün məcburidir)',
      reasonPlaceholder: 'Əməliyyatın qısa və aydın səbəbini yazın...',
      reasonRequired: 'Davam etmək üçün səbəb qeyd edilməlidir.',
      notifyUser: 'İstifadəçiyə bildiriş göndər',
      noRecords: 'Hələ heç bir qeyd yoxdur.',
      noFilterMatches: 'Seçilmiş filtrlərə uyğun nəticə tapılmadı.',
      errorTitle: 'Məlumatlar yüklənmədi',
      errorDesc: 'Serverlə əlaqə zamanı problem yarandı. Zəhmət olmasa yenidən cəhd edin.',
      bakuTimeNote: 'Bakı vaxtı (UTC+4, 24s)',
      azn: 'AZN',
      perHour: 'AZN / saat',
      perMatch: 'AZN / oyun',
      perPlayer: 'AZN / nəfər',
      maskPhones: 'Telefonları maskala',
      tableView: 'Cədvəl',
      cardView: 'Kartlar',
      actionSuccess: 'Əməliyyat uğurla yerinə yetirildi',
    },
    status: {
      active: 'Aktiv',
      suspended: 'Dayandırılıb',
      open: 'Açıq',
      full: 'Dolu',
      cancelled: 'Ləğv edilib',
      completed: 'Tamamlanıb',
      hidden: 'Gizlədilib',
      pending: 'Gözləyir',
      accepted: 'Qəbul edilib',
      rejected: 'Rədd edilib',
      passive: 'Passiv',
      review: 'İncələmədə',
      sent: 'Göndərilib',
      partial: 'Qismən',
      failed: 'Uğursuz',
    },
    skill: {
      amateur: 'Həvəskar',
      intermediate: 'Orta',
      pro: 'Peşəkar',
    },
    role: {
      gk: 'Qapıçı',
      def: 'Müdafiəçi',
      mid: 'Yarımmüdafiəçi',
      fwd: 'Hücumçu',
      player: 'Oyunçu',
    },
    dateRanges: {
      today: 'Bu gün',
      d7: 'Son 7 gün',
      d30: 'Son 30 gün',
      custom: 'Xüsusi',
    },
  },
  en: {
    brandBadge: 'Admin',
    backToApp: 'Back to main app',
    logout: 'Sign out',
    adminRole: 'Primary Admin',
    searchPlaceholder: 'Search users, matches, pitches...',
    quickActions: 'Quick jump',
    previewStateLabel: 'UI State',
    states: {
      ready: 'Normal',
      loading: 'Loading',
      empty: 'Empty',
      error: 'Error',
    },
    nav: {
      overview: 'Overview',
      users: 'Users',
      matches: 'Matches',
      requests: 'Join Requests',
      pitches: 'Pitches',
      reservations: 'Reservations',
      goalkeepers: 'Goalkeepers',
      ratings: 'Ratings',
      notifications: 'Notifications',
      audit: 'Audit Logs',
      settings: 'Settings',
    },
    common: {
      all: 'All',
      search: 'Search',
      clearFilters: 'Clear filters',
      rowsPerPage: 'Rows',
      showing: 'Showing',
      of: 'of',
      prev: 'Previous',
      next: 'Next',
      cancel: 'Cancel',
      confirm: 'Confirm',
      save: 'Save changes',
      close: 'Close',
      retry: 'Try again',
      details: 'Details',
      edit: 'Edit',
      hide: 'Hide',
      restore: 'Restore',
      suspend: 'Suspend',
      activate: 'Activate',
      reasonLabel: 'Reason (required for audit log)',
      reasonPlaceholder: 'Enter a clear moderation reason...',
      reasonRequired: 'A reason is required to proceed.',
      notifyUser: 'Send in-app notification to user',
      noRecords: 'No records exist yet.',
      noFilterMatches: 'No records match the selected filters.',
      errorTitle: 'Could not load data',
      errorDesc: 'Something went wrong while fetching records. Please retry.',
      bakuTimeNote: 'Baku time (UTC+4, 24h)',
      azn: 'AZN',
      perHour: 'AZN / hr',
      perMatch: 'AZN / match',
      perPlayer: 'AZN / player',
      maskPhones: 'Mask phone numbers',
      tableView: 'Table',
      cardView: 'Cards',
      actionSuccess: 'Action completed successfully',
    },
    status: {
      active: 'Active',
      suspended: 'Suspended',
      open: 'Open',
      full: 'Full',
      cancelled: 'Cancelled',
      completed: 'Completed',
      hidden: 'Hidden',
      pending: 'Pending',
      accepted: 'Accepted',
      rejected: 'Rejected',
      passive: 'Inactive',
      review: 'In review',
      sent: 'Sent',
      partial: 'Partial',
      failed: 'Failed',
    },
    skill: {
      amateur: 'Amateur',
      intermediate: 'Intermediate',
      pro: 'Pro',
    },
    role: {
      gk: 'Goalkeeper',
      def: 'Defender',
      mid: 'Midfielder',
      fwd: 'Forward',
      player: 'Player',
    },
    dateRanges: {
      today: 'Today',
      d7: 'Last 7 days',
      d30: 'Last 30 days',
      custom: 'Custom',
    },
  },
  ru: {
    brandBadge: 'Админ',
    backToApp: 'На главный сайт',
    logout: 'Выйти',
    adminRole: 'Главный админ',
    searchPlaceholder: 'Поиск игроков, матчей, полей...',
    quickActions: 'Быстрый переход',
    previewStateLabel: 'Состояние UI',
    states: {
      ready: 'Норма',
      loading: 'Загрузка',
      empty: 'Пусто',
      error: 'Ошибка',
    },
    nav: {
      overview: 'Обзор',
      users: 'Пользователи',
      matches: 'Матчи',
      requests: 'Заявки на участие',
      pitches: 'Поля',
      reservations: 'Бронирования',
      goalkeepers: 'Вратари',
      ratings: 'Оценки',
      notifications: 'Уведомления',
      audit: 'Журнал аудита',
      settings: 'Настройки',
    },
    common: {
      all: 'Все',
      search: 'Поиск',
      clearFilters: 'Сбросить фильтры',
      rowsPerPage: 'Строк',
      showing: 'Показано',
      of: 'из',
      prev: 'Назад',
      next: 'Далее',
      cancel: 'Отмена',
      confirm: 'Подтвердить',
      save: 'Сохранить',
      close: 'Закрыть',
      retry: 'Повторить',
      details: 'Подробнее',
      edit: 'Изменить',
      hide: 'Скрыть',
      restore: 'Восстановить',
      suspend: 'Заблокировать',
      activate: 'Активировать',
      reasonLabel: 'Причина (обязательно для аудита)',
      reasonPlaceholder: 'Укажите краткую причину действия...',
      reasonRequired: 'Необходимо указать причину.',
      notifyUser: 'Отправить уведомление пользователю',
      noRecords: 'Записей пока нет.',
      noFilterMatches: 'По выбранным фильтрам ничего не найдено.',
      errorTitle: 'Не удалось загрузить данные',
      errorDesc: 'Произошла ошибка при загрузке. Попробуйте ещё раз.',
      bakuTimeNote: 'Время Баку (UTC+4, 24ч)',
      azn: 'AZN',
      perHour: 'AZN / час',
      perMatch: 'AZN / матч',
      perPlayer: 'AZN / игрок',
      maskPhones: 'Скрыть телефоны',
      tableView: 'Таблица',
      cardView: 'Карточки',
      actionSuccess: 'Действие успешно выполнено',
    },
    status: {
      active: 'Активен',
      suspended: 'Приостановлен',
      open: 'Открыт',
      full: 'Заполнен',
      cancelled: 'Отменён',
      completed: 'Завершён',
      hidden: 'Скрыт',
      pending: 'Ожидает',
      accepted: 'Принято',
      rejected: 'Отклонено',
      passive: 'Неактивно',
      review: 'На проверке',
      sent: 'Отправлено',
      partial: 'Частично',
      failed: 'Ошибка',
    },
    skill: {
      amateur: 'Любитель',
      intermediate: 'Средний',
      pro: 'Профи',
    },
    role: {
      gk: 'Вратарь',
      def: 'Защитник',
      mid: 'Полузащитник',
      fwd: 'Нападающий',
      player: 'Игрок',
    },
    dateRanges: {
      today: 'Сегодня',
      d7: '7 дней',
      d30: '30 дней',
      custom: 'Период',
    },
  },
};

export function maskPhoneNumber(phone: string, masked: boolean): string {
  if (!masked) return phone;
  const trimmed = phone.trim();
  if (trimmed.length < 7) return '••••••';
  return `${trimmed.slice(0, 7)} ••• •• ${trimmed.slice(-2)}`;
}
