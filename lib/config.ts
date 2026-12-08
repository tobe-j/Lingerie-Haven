// Deliberately invalid until the merchant replaces it with a real number.
const PLACEHOLDER_WHATSAPP_NUMBER = "2340000000000";
export const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || PLACEHOLDER_WHATSAPP_NUMBER
).replace(/\D/g, "");

export function whatsappUrl(text?: string): string | null {
  if (!WHATSAPP_NUMBER) return null;
  return text ? `https://wa.me/${WHATSAPP_NUMBER}?text=${text}` : `https://wa.me/${WHATSAPP_NUMBER}`;
}
