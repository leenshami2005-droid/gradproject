const yearFirst = /^\d{4}-\d{2}-\d{2}$/;
const dayFirst = /^\d{2}-\d{2}-\d{4}$/;

export function displayPetBirthDate(value) {
  const date = typeof value === "string" ? value.trim() : "";
  return yearFirst.test(date) ? date.split("-").reverse().join("-") : date;
}

export function currentCalendarDay() {
  // Compare calendar dates at UTC midnight to avoid DST offsets.
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function parsePetBirthDate(value, today = currentCalendarDay()) {
  const date = displayPetBirthDate(value);
  if (!dayFirst.test(date)) return null;

  const [day, month, year] = date.split("-");
  if (year === "0000") return null;

  const isoDate = `${year}-${month}-${day}`;
  const birth = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(birth.getTime()) || birth.toISOString().slice(0, 10) !== isoDate || birth > today) {
    return null;
  }
  return birth;
}
