import { useContext, useRef, useState } from "react";
import { View } from "react-native";
import { db } from "../../../config/firebase";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import VetPage from "../../veterinarian/components/VetPage";
import { petImageUri } from "../../pets/utils/petPayload";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import { styles } from "../../../shared/theme/rifqTheme";
import { ClinicTitle } from "../components/ClinicCard";
import { Chip, Feedback, Photo, Strip } from "../components/Controls";
import { createBooking, conflict } from "../services/bookings";
import { useAvailability, useClock, useDirectory, useOwnerPets } from "../services/useAppointments";
import { calendar, dateLabel, slotId, slots, timeLabel } from "../utils/schedule";

export default function BookAppointmentScreen({ navigation, route }) {
  const { state: { user, profile } } = useContext(AuthContext);
  const source = useDirectory(route.params.id);
  const [done, finish] = useState(false);
  return <VetPage title="حجز موعد" onBack={done ? navigation.popToTop : navigation.goBack}>
    {done ? <>
      <Copy bold>تم إرسال طلب الحجز بنجاح، بانتظار موافقة الطبيب.</Copy>
      <Button label="حجوزاتي" onPress={() => {
        navigation.popToTop();
        navigation.navigate("MyAppointments");
      }} />
    </> : source.rows.length ? <BookingForm clinic={source.rows[0]} uid={user.uid}
      initialPhone={profile?.whatsappNumber || user.phoneNumber || ""} finish={finish} />
      : <Feedback source={source} />}
  </VetPage>;
}

function BookingForm({ clinic, uid, initialPhone, finish }) {
  const pets = useOwnerPets(uid);
  const now = useClock();
  const [form, setForm] = useState({ phone: initialPhone, notes: "", custom: "", reason: "" });
  const { petId, reason, dateKey, timeKey } = form;
  const availability = useAvailability(clinic.id, dateKey);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const reserved = new Set(availability.rows.map(r => r.id));
  const times = slots(clinic, dateKey, reserved, now);
  const stale = timeKey != null && !availability.loading && !availability.error && !times.includes(timeKey);
  const unavailable = reserved.has(slotId(dateKey, timeKey)) ? conflict : "تغيّر التوفر. اختر موعداً متاحاً.";
  function update(fields) {
    setError("");
    setForm(old => ({ ...old, ...fields }));
  }
  async function submit() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await createBooking(db, uid, clinic.id, form);
      finish(true);
    } catch (e) {
      if (e.message === conflict) {
        update({ timeKey: null });
        availability.retry();
      }
      setError(/^[\u0600-\u06ff]/.test(e.message) ? e.message : "تعذر إرسال الطلب. تحقق من الاتصال وتوفّر الموعد.");
      lock.current = false;
      setBusy(false);
    }
  }
  return <View style={styles.stack} pointerEvents={busy ? "none" : "auto"}>
    <View style={styles.row}><ClinicTitle clinic={clinic} /></View>
    <Copy bold>اختيار الحيوان (اختياري)</Copy>
    <Feedback source={pets} />
    <Strip>
      <Chip label="بدون حيوان" selected={!petId} onPress={() => update({ petId: null })} />
      {pets.rows.filter(p => !p.deletingHealth).map(p =>
        <View key={p.id} style={styles.row}>
          <Photo uri={petImageUri(p)} pet />
          <Chip label={p.name + " · " + p.species} selected={petId === p.id} onPress={() => update({ petId: p.id })} />
        </View>)}
    </Strip>
    <Copy bold>سبب الزيارة</Copy>
    <View style={[styles.row, { flexWrap: "wrap" }]}>
      {[...new Set([...clinic.services, "أخرى"])].map(s =>
        <Chip key={s} label={s} selected={reason === s} onPress={() => update({ reason: s })} />)}
    </View>
    {reason === "أخرى" && <FormInput label="وضّح السبب" maxLength={120} value={form.custom} onChangeText={custom => update({ custom })} />}
    <Copy bold>تاريخ الموعد</Copy>
    <Strip>{calendar(now, clinic).map(key => <Chip key={key} label={dateLabel(key)}
      selected={key === dateKey} onPress={() => update({ dateKey: key, timeKey: null })} />)}</Strip>
    <Copy bold>وقت الموعد (بتوقيت عمّان)</Copy>
    <Feedback source={availability} empty={!dateKey ? "اختر اليوم لعرض الأوقات." : !times.length && "لا توجد أوقات متاحة لهذا اليوم."} />
    {!availability.loading && !availability.error && <View style={[styles.row, { flexWrap: "wrap" }]}>
      {times.map(m => <Chip key={m} selected={m === timeKey} label={timeLabel(m)} onPress={() => update({ timeKey: m })} />)}
    </View>}
    <FormInput label="رقم الواتساب" keyboardType="phone-pad" placeholder="0791234567"
      value={form.phone} onChangeText={phone => update({ phone })} />
    <FormInput label="ملاحظات إضافية (اختياري)" multiline maxLength={500} value={form.notes} onChangeText={notes => update({ notes })} />
    {!busy && (!!error || stale) && <Copy style={styles.error}>{error || unavailable}</Copy>}
    <Button label={busy ? "جارٍ الإرسال…" : "إرسال طلب الحجز"} onPress={submit}
      disabled={busy || stale || availability.loading || availability.error} />
  </View>;
}
