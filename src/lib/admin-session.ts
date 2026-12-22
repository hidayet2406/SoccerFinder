export const ADMIN_COOKIE_NAME = 'sf_admin_session';
const SESSION_SECONDS = 60 * 60 * 8;

function encode(value: Uint8Array): string {
  let binary = '';
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decode(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized + '='.repeat((4 - (normalized.length % 4)) % 4));
  const result = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) result[index] = binary.charCodeAt(index);
  return result;
}

async function getSigningKey(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export function getAdminSessionMaxAge() {
  return SESSION_SECONDS;
}

export async function createAdminSession(username: string, secret: string): Promise<string> {
  const payload = `${username}|${Math.floor(Date.now() / 1000) + SESSION_SECONDS}`;
  const encodedPayload = encode(new TextEncoder().encode(payload));
  const key = await getSigningKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encodedPayload));
  return `${encodedPayload}.${encode(new Uint8Array(signature))}`;
}

export async function verifyAdminSession(token: string | undefined, secret: string | undefined): Promise<boolean> {
  if (!token || !secret) return false;
  const [encodedPayload, encodedSignature, extra] = token.split('.');
  if (!encodedPayload || !encodedSignature || extra) return false;
  try {
    const key = await getSigningKey(secret);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      new Uint8Array(decode(encodedSignature)),
      new TextEncoder().encode(encodedPayload)
    );
    if (!valid) return false;
    const [username, expiresAt] = new TextDecoder().decode(decode(encodedPayload)).split('|');
    return Boolean(
      username &&
      username === process.env.ADMIN_USERNAME &&
      Number(expiresAt) > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

export async function isAdminRequest(request: Request): Promise<boolean> {
  const cookieHeader = request.headers.get('cookie') ?? '';
  const cookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_COOKIE_NAME}=`));
  const token = cookie ? decodeURIComponent(cookie.slice(ADMIN_COOKIE_NAME.length + 1)) : undefined;
  return verifyAdminSession(token, process.env.ADMIN_SESSION_SECRET);
}
