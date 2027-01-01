import { collection, deleteDoc, doc, getDocsFromServer, limit, onSnapshot, query,
  runTransaction, serverTimestamp, updateDoc, where, writeBatch } from "firebase/firestore";
import { auth, db } from "../../../config/firebase";
import { sections } from "../utils/health";

const records = (petId, kind) => collection(db, "pets", petId, kind);

// Also scope children to the original owner if an old client deletes and reuses a pet ID.
const owned = (petId, kind) => query(records(petId, kind), where("ownerId", "==", auth.currentUser.uid));

export function watchHealth(petId, receive, fail) {
  if (!auth.currentUser) {
    fail();
    return;
  }
  const stops = Object.entries(sections).map(([kind, { date, next }]) =>
    onSnapshot(owned(petId, kind), snapshot => {
      receive(kind, snapshot.docs.map(item => {
        const data = item.data();
        data[date] = data[date].toDate();
        if (next && data[next]) data[next] = data[next].toDate();
        return { ...data, id: item.id };
      }));
    }, fail));
  return () => stops.forEach(stop => stop());
}

export function removeRecord(petId, kind, record) {
  return deleteDoc(doc(records(petId, kind), record.id));
}

export function saveRecord(petId, kind, record, mode, data) {
  const group = records(petId, kind);
  const source = record && doc(group, record.id);
  const target = doc(group);
  return runTransaction(db, async transaction => {
    if (source) {
      const current = (await transaction.get(source)).data();
      if (!current || !current.updatedAt?.isEqual(record.updatedAt)) throw new Error("stale");
    }
    const updatedAt = serverTimestamp();
    if (mode === "edit") {
      transaction.update(source, { ...data, updatedAt });
      return;
    }
    if (mode === "complete") {
      if (kind === "appointments") {
        transaction.update(source, { status: "completed", updatedAt });
        return;
      }
      transaction.update(source, { reminderStatus: "completed", updatedAt });
    }
    transaction.set(target, { ...data, ownerId: auth.currentUser.uid, createdAt: updatedAt, updatedAt });
  });
}

// Block concurrent record creation during cleanup. A retry resumes after partial failure.
export async function deletePetWithHealth(petId) {
  const pet = doc(db, "pets", petId);
  await updateDoc(pet, { deletingHealth: true });
  for (const kind of Object.keys(sections)) {
    const page = query(owned(petId, kind), limit(200));
    while (true) {
      const snapshot = await getDocsFromServer(page);
      if (snapshot.empty) break;
      const batch = writeBatch(db);
      snapshot.forEach(item => batch.delete(item.ref));
      await batch.commit();
      if (snapshot.size < 200) break;
    }
  }
  await deleteDoc(pet);
}
