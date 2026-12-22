export function getSiteUrl(fallback?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const browserOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const value = fallback || browserOrigin || configured || '';
  return value.replace(/\/+$/, '');
}
