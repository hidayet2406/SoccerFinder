export function getSiteUrl(fallback?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const value = configured || fallback || (typeof window !== 'undefined' ? window.location.origin : '');
  return value.replace(/\/+$/, '');
}
