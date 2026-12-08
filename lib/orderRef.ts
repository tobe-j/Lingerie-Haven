/** Short, readable order number for emails and the merchant screen, e.g. LH-3F2B8C1E. Display only. */
export function shortRef(reference: string): string {
  const hex = reference.replace(/^LH-/i, "");
  return `LH-${hex.slice(0, 8).toUpperCase()}`;
}
