export function getAzerbaijanPhoneDigits(value: string): string {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('994')) digits = digits.slice(3);
  return digits;
}

export function formatAzerbaijanPhoneLocal(value: string): string {
  const digits = getAzerbaijanPhoneDigits(value).slice(0, 9);
  return [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)]
    .filter(Boolean)
    .join(' ');
}

export function canonicalizeAzerbaijanPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!/^\+?[\d\s()-]+$/.test(trimmed)) return null;
  if (trimmed.startsWith('+') && !trimmed.startsWith('+994')) return null;
  const digits = getAzerbaijanPhoneDigits(trimmed);
  return digits.length === 9 ? `+994${digits}` : null;
}
