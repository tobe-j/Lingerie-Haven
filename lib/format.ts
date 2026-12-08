export function formatNaira(num: number | string): string {
  return "₦" + Number(num).toLocaleString("en-NG");
}
