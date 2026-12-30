import { currentCalendarDay, parsePetBirthDate } from "./petBirthDate.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const yearForms = ["سنة", "سنتان", "سنوات", "سنة"];
const monthForms = ["شهر", "شهران", "أشهر", "شهرًا"];
const dayForms = ["يوم", "يومان", "أيام", "يومًا"];

function formatDuration(count, [singular, dual, plural, accusative]) {
  if (count === 1) return singular;
  if (count === 2) return dual;

  const digits = String(count).replace(/\d/g, (digit) => ARABIC_DIGITS[digit]);
  const remainder = count % 100;
  if (remainder >= 3 && remainder <= 10) return `${digits} ${plural}`;
  if (remainder >= 11) return `${digits} ${accusative}`;
  return `${digits} ${singular}`;
}

export function formatPetAge(pet) {
  const estimatedAge = typeof pet?.estimatedAge === "string" ? pet.estimatedAge.trim() : "";
  const fallback = estimatedAge || "غير محدد";
  const today = currentCalendarDay();
  const birth = parsePetBirthDate(pet?.birthDate, today);
  if (!birth) return fallback;

  let months = (today.getUTCFullYear() - birth.getUTCFullYear()) * 12
    + today.getUTCMonth() - birth.getUTCMonth();
  const tomorrow = new Date(today.getTime() + DAY_MS);
  // In a shorter month, the last day counts as the monthly anniversary.
  if (today.getUTCDate() < birth.getUTCDate() && tomorrow.getUTCDate() !== 1) {
    months -= 1;
  }

  if (months >= 12) return formatDuration(Math.floor(months / 12), yearForms);
  if (months >= 1) return formatDuration(months, monthForms);
  return formatDuration((today - birth) / DAY_MS, dayForms);
}
