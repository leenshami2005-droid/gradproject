import { visibilityVersion } from "./directory.js";
import { collection, doc, getDocFromServer, runTransaction, serverTimestamp, Timestamp } from "firebase/firestore";
import { completeListing } from "../../veterinarian/utils/clinic.js";
import { slotId, slots, startMillis, transitions } from "../utils/schedule.js";
import { normalizeWhatsAppNumber } from "../../sos/utils/whatsappNumber.js";

export const conflict = "عذراً، تم حجز هذا الموعد، يرجى اختيار وقت آخر.";
export function bookingFields(input) {
  const whatsappNumber = normalizeWhatsAppNumber(input.phone);
  if (!whatsappNumber) throw new Error("أدخل رقم واتساب صالحاً.");
  const visitReason = input.reason === "أخرى" ? input.custom.trim() : input.reason;
  if (!input.reason || !visitReason || visitReason.length > 120) throw new Error("اختر سبب الزيارة أو اكتب السبب.");
  if (!input.dateKey || input.timeKey == null) throw new Error("اختر تاريخ الموعد ووقته.");
  return { whatsappNumber, visitReason, service: input.reason, notes: input.notes.trim() };
}

export async function createBooking(db, ownerId, veterinarianId, input) {
  const fields = bookingFields(input);
  const { dateKey, timeKey, petId } = input;
  const key = slotId(dateKey, timeKey);
  const slot = doc(db, "clinicSlots", veterinarianId, "slots", key);
  const appointment = doc(collection(db, "veterinaryAppointments"));
  await runTransaction(db, async tx => {
    if ((await tx.get(slot)).exists()) throw new Error(conflict);
    const clinic = (await tx.get(doc(db, "publicClinics", veterinarianId))).data();
    const owner = (await tx.get(doc(db, "users", ownerId))).data();
    if (owner?.accountType !== "personal" || clinic?.visibilityVersion !== visibilityVersion || !completeListing(clinic) ||
      !slots(clinic, dateKey, new Set(), Date.now()).includes(timeKey) ||
      (fields.service !== "أخرى" && !clinic.services.includes(fields.service))) {
      throw new Error("تغيّر التوفر. اختر موعداً متاحاً.");
    }
    let petSnapshot = null;
    if (petId) {
      const pet = (await tx.get(doc(db, "pets", petId))).data();
      if (pet?.ownerId !== ownerId || pet.deletingHealth) throw new Error("اختر حيواناً متاحاً أو ألغِ الاختيار.");
      petSnapshot = { name: pet.name, species: pet.species, imageUrl: pet.imageUrl ?? null };
    }
    tx.set(appointment, {
      ownerId, ownerName: owner.name, veterinarianId, veterinarianName: clinic.veterinarianName,
      clinicName: clinic.clinicName, clinicImageUrl: clinic.imageUrl, clinicPhone: clinic.whatsappNumber,
      clinicLocation: clinic.location, petId: petId || null, petSnapshot, ...fields, dateKey, timeKey, slotId: key,
      appointmentDateTime: Timestamp.fromMillis(startMillis(dateKey, timeKey)),
      status: "pending", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    tx.set(slot, { appointmentId: appointment.id, dateKey, timeKey, createdAt: serverTimestamp() });
  }).catch(async error => {
    // Rules can deny the losing race before Firestore retries its transaction.
    if (["permission-denied", "aborted"].includes(error.code) && (await getDocFromServer(slot)).exists()) {
      throw new Error(conflict);
    }
    throw error;
  });
  return appointment.id;
}

export async function changeBooking(db, uid, id, status) {
  const ref = doc(db, "veterinaryAppointments", id);
  await runTransaction(db, async tx => {
    const item = (await tx.get(ref)).data();
    const vet = item?.veterinarianId === uid;
    if (!item || (!vet && item.ownerId !== uid) ||
        !transitions({ ...item, start: item.appointmentDateTime.toMillis() }, vet, Date.now()).includes(status)) {
      throw new Error("Invalid transition");
    }
    const slot = doc(db, "clinicSlots", item.veterinarianId, "slots", item.slotId);
    if ((await tx.get(slot)).data()?.appointmentId !== id) throw new Error("Reservation changed");
    if (status === "cancelled" || status === "rejected") tx.delete(slot);
    tx.update(ref, {
      status, updatedAt: serverTimestamp(), [status + "At"]: serverTimestamp(),
      ...(status === "cancelled" ? { cancelledBy: uid } : {}),
    });
  });
}
