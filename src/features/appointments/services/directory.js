import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { bookingReady } from "../../veterinarian/utils/clinic.js";
import { isVeterinarian } from "../../auth/utils/registration.js";

export function publicClinic(profile) {
  if (!isVeterinarian(profile) || !profile.clinic || !bookingReady(profile)) return null;
  const c = profile.clinic;
  return {
    veterinarianId: profile.uid, veterinarianName: profile.name, clinicName: c.name,
    address: c.address || "", description: c.description || "", location: c.location,
    imageUrl: c.imageUrl || null, services: c.services, workingDays: c.workingDays,
    openingTime: c.openingTime, closingTime: c.closingTime, whatsappNumber: c.whatsappNumber,
  };
}

// Run on verified session entry and on each clinic/name edit. Re-read the profile
// in the transaction so a concurrent review or edit cannot publish stale data.
export function syncClinic(db, uid, changes = {}) {
  const user = doc(db, "users", uid);
  const listing = doc(db, "publicClinics", uid);
  return runTransaction(db, async tx => {
    const current = (await tx.get(user)).data();
    if (current?.uid !== uid) throw new Error("Session changed");
    const next = { ...current, ...changes };
    const editing = Object.keys(changes).length > 0;
    const restriction = isVeterinarian(current) && (await tx.get(doc(db,"restrictions",uid))).data();
    const projection = restriction?.expiresAt?.toMillis()>Date.now()?null:publicClinic(next);
    if (isVeterinarian(current)) {
      const previous = await tx.get(listing);
      if (projection) {
        if (editing || !previous.exists() || Object.entries(projection).some(([key, value]) =>
          JSON.stringify(previous.get(key)) !== JSON.stringify(value))) {
          tx.set(listing, { ...projection, updatedAt: serverTimestamp() });
        }
      } else if (previous.exists()) tx.delete(listing);
    }
    if (editing) tx.update(user, { ...changes, updatedAt: serverTimestamp() });
    return next;
  });
}
