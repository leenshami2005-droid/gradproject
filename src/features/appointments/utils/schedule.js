import { validCoordinates } from "../../auth/utils/registration.js";
import { days, firstSlot } from "../../veterinarian/utils/clinic.js";
import { sortByDistance } from "../../../shared/utils/locationUtils.js";

// Jordan observes UTC+03 year-round. Keep the same civil clock in firestore.rules.
// UTC accessors below read Amman wall time, independent of the device timezone.
const offset = 3 * 3600000;
export const dayMs = 86400000;
export const horizon = 30 * dayMs;
export const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
export const dateKey = instant => Number(new Date(+instant + offset).toISOString().slice(0, 10).replaceAll("-", ""));
export function calendarDay(key) {
  return Date.UTC(Math.floor(key / 10000), Math.floor(key / 100) % 100 - 1, key % 100);
}
export const weekday = key => days[(new Date(calendarDay(key)).getUTCDay() + 1) % 7];
export const startMillis = (key, minute) => calendarDay(key) - offset + minute * 60000;
export const slotId = (key, minute) => key + "_" + minute;
export const dateLabel = key => weekday(key) + " " + key % 100 + "/" + Math.floor(key / 100) % 100 + "/" + Math.floor(key / 10000);
export const timeLabel = minute => (Math.floor(minute / 60) % 12 || 12) + ":" +
  String(minute % 60).padStart(2, "0") + (minute < 720 ? " ص" : " م");

export function calendar(now, clinic) {
  return Array.from({ length: 31 }, (_, i) => dateKey(+now + i * dayMs))
    .filter(key => !clinic || clinic.workingDays.includes(weekday(key)));
}

export function slots(clinic, key, reserved, now) {
  if (!key || !clinic.workingDays.includes(weekday(key))) return [];
  const available = [];
  const first = firstSlot(clinic.openingTime);
  for (let m = first; m + 30 <= minutes(clinic.closingTime); m += 30) {
    const instant = startMillis(key, m);
    if (instant > +now && instant <= +now + horizon && !reserved.has(slotId(key, m))) available.push(m);
  }
  return available;
}

export function isOpen(clinic, now) {
  const key = dateKey(now);
  return clinic.workingDays.includes(weekday(key)) &&
    +now >= startMillis(key, minutes(clinic.openingTime)) && +now < startMillis(key, minutes(clinic.closingTime));
}

export const validPoint = point => validCoordinates(point?.latitude, point?.longitude);

export function clinicAddress(address) {
  if (typeof address !== "string" || !/[a-zA-Zء-ي]/.test(address)) return "";
  if (/[0-9٠-٩][.٫][0-9٠-٩]+|°|latitude|longitude/i.test(address)) return "";
  return address.trim();
}

export function monthGrid(month) {
  const first = calendarDay(month * 100 + 1);
  const pad = (new Date(first).getUTCDay() + 1) % 7;
  const count = new Date(Date.UTC(Math.floor(month / 100), month % 100, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((pad + count) / 7) * 7 }, (_, i) =>
    i < pad || i >= pad + count ? null : month * 100 + i - pad + 1);
}

export function filterClinics(rows, search, service, origin) {
  const text = search.trim().toLowerCase();
  const matches = rows.filter(c => (!service || c.services.includes(service)) &&
    (c.clinicName || "").toLowerCase().includes(text));
  if (!validPoint(origin)) return matches;
  return sortByDistance(matches.map(c => validPoint(c.location) ? c : { ...c, location: null }), origin);
}

export const labels = {
  pending: "بانتظار الموافقة", accepted: "مؤكد", rejected: "مرفوض", cancelled: "ملغي", completed: "مكتمل",
};
export const overdue = (item, now) => ["accepted", "pending"].includes(item.status) && item.start <= +now;
export function transitions(item, vet, now) {
  if (!vet) return ["pending", "accepted"].includes(item.status) ? ["cancelled"] : [];
  if (item.status === "pending") return item.start > +now ? ["accepted", "rejected"] : ["rejected"];
  if (item.status === "accepted") return item.start <= +now ? ["completed", "cancelled"] : ["cancelled"];
  return [];
}

export function groupBookings(rows, now) {
  const sorted = [...rows].sort((a, b) => a.start - b.start);
  const today = dateKey(now);
  return {
    today: sorted.filter(a => a.status === "accepted" && a.dateKey === today),
    pending: sorted.filter(a => a.status === "pending" && a.start > +now),
    accepted: sorted.filter(a => a.status === "accepted" && a.start > +now),
    overdue: sorted.filter(a => overdue(a, now)).reverse(),
    completed: sorted.filter(a => a.status === "completed").reverse(),
    cancelled: sorted.filter(a => ["cancelled", "rejected"].includes(a.status)).reverse(),
  };
}

export function petTasks(manual, bookings, petId, now) {
  const items = new Map();
  for (const a of bookings) {
    if (a.petId === petId && a.status === "accepted" && a.start > +now) {
      items.set(a.id, { kind: "clinic", record: a, due: new Date(calendarDay(a.dateKey)) });
    }
  }
  function time(item) {
    return item.kind === "clinic" ? item.record.timeKey :
      item.record.appointmentTime ? minutes(item.record.appointmentTime) : -1;
  }
  return [...manual, ...items.values()].sort((a, b) => +a.due - +b.due || time(a) - time(b));
}

export function scopedBookings(rows,now,day) {
  const scoped=day ? rows.filter(a=>a.dateKey===day) : rows;
  return {...groupBookings(scoped,now), confirmed:scoped.filter(a=>a.status==="accepted").sort((a,b)=>a.start-b.start)};
}
