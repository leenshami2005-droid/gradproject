import { directoryQuery } from "./directory";
import {activeRestriction} from "../../admin/services/moderation";
import {completeListing} from "../../veterinarian/utils/clinic";
import { useCallback, useContext, useMemo, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { collection, doc, query, where } from "firebase/firestore";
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

function useLive(ref) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    if (!ref) return;
    const fail = () => setResult({ ref, error: true, attempt });
    return watchData(ref, "booking data", snapshot => {
      if (!snapshot.docs && !snapshot.exists()) return setResult({ ref, missing: true, attempt });
      const rows = (snapshot.docs || [snapshot]).map(s => {
        const data = s.data();
        return { ...data, id: s.id, start: data.appointmentDateTime?.toMillis?.() };
      });
      setResult({ ref, rows, attempt });
    }, fail);
  }, [ref, attempt]));
  const current = result?.ref === ref && result.attempt === attempt ? result : null;
  return { rows: current?.rows ?? [], loading: !!ref && !current, error: current?.error, missing: current?.missing,
    retry: () => setAttempt(n => n + 1) };
}

export function useDirectory(id) {
  const source=useLive(useMemo(() => id ? doc(db, "publicClinics", id) : directoryQuery(db), [id]));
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
  const blocked=restriction.loading?"جارٍ التحقق من الصلاحيات…":restriction.error?"تعذّر التحقق من الصلاحيات.":profile?.verificationStatus!=="verified"?"يتطلب قبول الموعد وإكماله توثيق الحساب.":"لا يمكن قبول الموعد أو إكماله أثناء تقييد الحساب.";
  return { ...useLive(ref), vet, uid, verified, blocked, retryPermission:restriction.error?restriction.retry:null };
}

export function useOwnerPets(uid) {
  return useLive(useMemo(() => query(collection(db, "pets"), where("ownerId", "==", uid)), [uid]));
}
