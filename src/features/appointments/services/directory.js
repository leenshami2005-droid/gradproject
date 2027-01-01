import { collection, query, where, doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { bookingReady,completeClinic,clinicState,visibilityVersion } from "../../veterinarian/utils/clinic.js";
import { isVeterinarian } from "../../auth/utils/registration.js";

export { visibilityVersion };

export function directoryQuery(db) {
  return query(collection(db, "publicClinics"), where("visibilityVersion", "==", visibilityVersion));
}

export function publicClinic(profile) {
  if (!isVeterinarian(profile) || !profile.clinic || !bookingReady(profile)) return null;
  const c = profile.clinic;
  return {
    visibilityVersion, veterinarianId: profile.uid, veterinarianName: profile.name, clinicName: c.name,
    address: c.address || "", description: c.description || "", location: c.location,
    imageUrl: c.imageUrl || null, services: c.services, workingDays: c.workingDays,
    openingTime: c.openingTime, closingTime: c.closingTime, whatsappNumber: c.whatsappNumber,
  };
}

// Run on verified session entry and on each clinic/name edit. Re-read the profile
// in the transaction so a concurrent review or edit cannot publish stale data.
export function syncClinic(db, uid, changes = {}, operations=null) {
  const user = doc(db, "users", uid);
  const listing = doc(db, "publicClinics", uid);
  return runTransaction(db, async tx => {
    const current = (await tx.get(user)).data();
    if (current?.uid !== uid) throw new Error("Session changed");
    if (operations && (current.verificationStatus!=="verified" ||
      Object.keys(operations).some(field=>!["description","whatsappNumber","workingDays","services","openingTime","closingTime","imageUrl","imagePublicId"].includes(field)))) {
      throw new Error("تغيّرت صلاحيات تعديل العيادة.");
    }
    const patch=operations?{clinic:{...current.clinic,...operations}}:changes;
    const next = { ...current, ...patch };
    const editing = Object.keys(patch).length > 0;
    // Do not rewrite historical listings just because the owner signed in.
    if (!editing && current.verificationStatus==="verified" && !current.clinicDisabled && !completeClinic(current.clinic)) return current;
    const restriction = isVeterinarian(current) && (await tx.get(doc(db,"restrictions",uid))).data();
    const projection = restriction?.expiresAt?.toMillis()>Date.now()?null:publicClinic(next);
    if (isVeterinarian(current)) {
      const previous = await tx.get(listing);
      // A session refresh or private edit is never a migration.
      if (current.clinicPublicationVersion !== visibilityVersion ||
          (previous.exists() && previous.get("visibilityVersion") !== visibilityVersion)) {
        if ("clinicVisible" in patch) throw new Error("يتطلب نشر العيادة مراجعة طلب التوثيق مجدداً.");
        if (editing) tx.update(user, { ...patch, updatedAt: serverTimestamp() });
        return next;
      }
      const application = current.verificationStatus === "verified"
        ? (await tx.get(doc(db,"verificationRequests",uid))).data() : null;
      const state = clinicState(next,application,previous.exists(),!!restriction);
      if ("clinicVisible" in patch && !state.eligible) throw new Error("راجع بيانات العيادة والتوثيق.");
      if (projection && state.eligible && state.shown) {
        if (editing || !previous.exists() || Object.entries(projection).some(([key, value]) =>
          JSON.stringify(previous.get(key)) !== JSON.stringify(value))) {
          tx.set(listing, { ...projection, updatedAt: serverTimestamp() });
        }
      } else if (previous.exists()) tx.delete(listing);
    }
    if (editing) tx.update(user, { ...patch, updatedAt: serverTimestamp() });
    return next;
  });
}
