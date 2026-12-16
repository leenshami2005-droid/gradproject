// Local input defaults to Jordan. Other countries require an explicit prefix.
/** @param {string} input */
export function normalizeWhatsAppNumber(input) {
  const number = input
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/[\s().\-\u200e\u200f]/g, "")
    .replace(/^00/, "+");

  if (/^07\d{8}$/.test(number)) return "+962" + number.slice(1);
  if (number.startsWith("+962")) {
    return /^\+9627\d{8}$/.test(number) ? number : null;
  }
  return /^\+[1-9]\d{7,14}$/.test(number) ? number : null;
}
