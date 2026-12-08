/**
 * Turns a phone number as customers type it (08012345678, +234 801 234 5678, 234-801...) into the digits-only
 * international form wa.me links need (2348012345678). Numbers that don't look Nigerian are left as digits.
 */
export function toWhatsAppNumber(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0") && digits.length === 11) return `234${digits.slice(1)}`;
  return digits;
}

/** 2348012345678 -> "+234 801 234 5678" (for showing a number to people). */
export function formatInternational(input: string): string {
  const digits = input.replace(/\D/g, "");
  return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d+)$/, "+$1 $2 $3 $4") || `+${digits}`;
}
