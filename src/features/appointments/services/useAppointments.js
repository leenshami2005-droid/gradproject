import {activeRestriction} from "../../admin/services/moderation";
import {completeListing} from "../../veterinarian/utils/clinic";
import { useCallback, useContext, useMemo, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { collection, doc, getDocFromServer, query, where } from "firebase/firestore";
import { db } from "../../../config/firebase";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { isVeterinarian } from "../../auth/utils/registration";
import { watchData } from "../../sos/services/watchData";

export function useClock() {
  const [now, setNow] = useState(Date.now);
  useFocusEffect(useCallback(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = setInterval(refresh, 15000);
    const subscription = AppState.addEventListener("change", refresh);
    return () => { clearInterval(timer); subscription.remove(); };
  }, []));
  return now;
}

// Legacy listings predate the current publication checks. A direct server read
// validates each one against the private approval without exposing that record.
async function checkLegacy(row) {
  if (row.visibilityVersion === 1) return row;
  try {
    const snap = await getDocFromServer(doc(db,"publicClinics",row.id));
    return snap.exists() ? {...snap.data(),id:snap.id} : null;
  } catch (error) {
    if (error.code === "permission-denied") return null;
    throw error;
  }
}

function useLive(ref) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    if (!ref) return;
    let version = 0;
    const fail = () => {
      version++;
      setResult({ ref, error: true, attempt });
    };
    const stop = watchData(ref, "booking data", snapshot => {
      const current = ++version;
      if (!snapshot.docs && !snapshot.exists()) return setResult({ ref, missing: true, attempt });
      const rows = (snapshot.docs || [snapshot]).map(s => {
        const data = s.data();
        return { ...data, id: s.id, start: data.appointmentDateTime?.toMillis?.() };
      });
      if (ref.path === "publicClinics" && rows.some(row => row.visibilityVersion !== 1)) {
        setResult({ref,rows:rows.filter(row => row.visibilityVersion === 1),attempt,loading:true});
        Promise.all(rows.map(checkLegacy)).then(checked => {
          if (current === version) setResult({ref, rows:checked.filter(Boolean),attempt});
        }).catch(() => { if (current === version) fail(); });
      } else setResult({ ref, rows, attempt });
    }, fail);
    return () => { version++; stop(); };
  }, [ref, attempt]));
  const current = result?.ref === ref && result.attempt === attempt ? result : null;
  return { rows: current?.rows ?? [], loading: !!ref && (!current || !!current.loading), error: current?.error, missing: current?.missing,
    retry: () => setAttempt(n => n + 1) };
}

export function useDirectory(id) {
  const source=useLive(useMemo(() => id ? doc(db, "publicClinics", id) : collection(db, "publicClinics"), [id]));
  const rows=useMemo(()=>source.rows.filter(completeListing),[source.rows]);
  return {...source,rows,missing:source.missing || (!!id && source.rows.length>0 && !rows.length)};
}

export function useAvailability(uid, date) {
  return useLive(useMemo(() => date ? query(collection(db, "clinicSlots", uid, "slots"),
    where("dateKey", "==", date)) : null, [uid, date]));
}

export function useBookings({ petId, id } = {}) {
  const { state: { profile, user } } = useContext(AuthContext);
  const vet = isVeterinarian(profile);
  const uid = user?.uid;
  const ref = useMemo(() => {
    if (!uid) return null;
    if (id) return doc(db, "veterinaryAppointments", id);
    const filters = [where(vet ? "veterinarianId" : "ownerId", "==", uid)];
    if (petId) filters.push(where("petId", "==", petId), where("status", "==", "accepted"));
    return query(collection(db, "veterinaryAppointments"), ...filters);
  }, [uid, vet, petId, id]);
  const restriction = useLive(useMemo(() => vet && uid ? doc(db,"restrictions",uid) : null,[uid,vet]));
  const verified = profile?.verificationStatus === "verified" && !restriction.loading &&
    !restriction.error && !activeRestriction(restriction.rows[0]);
  return { ...useLive(ref), vet, uid, verified };
}

export function useOwnerPets(uid) {
  return useLive(useMemo(() => query(collection(db, "pets"), where("ownerId", "==", uid)), [uid]));
}
