import { useCallback, useContext, useRef, useState } from "react";
import BookingCalendar from "../components/BookingCalendar";
import { Pressable, View } from "react-native";
import { db } from "../../../config/firebase";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import VetPage from "../../veterinarian/components/VetPage";
import { petImageUri } from "../../pets/utils/petPayload";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { ClinicTitle } from "../components/ClinicCard";
import { Chip, Feedback, Photo, Strip } from "../components/Controls";
import { createBooking, conflict } from "../services/bookings";
import { useAvailability, useClock, useDirectory, useOwnerPets } from "../services/useAppointments";
import { slotId, slots, timeLabel } from "../utils/schedule";

export default function BookAppointmentScreen({ navigation, route }) {
  const {
    state: { user, profile },
  } = useContext(AuthContext);
  const source = useDirectory(route.params.id);
  const [done, finish] = useState(false);
  return (
    <VetPage arabic title="حجز موعد" onBack={done ? navigation.popToTop : navigation.goBack}>
      {done ? (
        <>
          <Copy bold>تم إرسال طلب الحجز بنجاح، بانتظار موافقة الطبيب.</Copy>
          <Button
            label="حجوزاتي"
            onPress={() => {
              navigation.popToTop();
              navigation.navigate("MyAppointments");
            }}
          />
        </>
      ) : source.rows.length ? (
        <BookingForm
          clinic={source.rows[0]}
          uid={user.uid}
          initialPhone={profile?.whatsappNumber || user.phoneNumber || ""}
          finish={finish}
        />
      ) : (
        <Feedback source={source} />
      )}
    </VetPage>
  );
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
  const selectablePets = pets.rows.filter((p) => !p.deletingHealth);
  const reserved = new Set(availability.rows.map((r) => r.id));
  const times = slots(clinic, dateKey, new Set(), now);
  const stale =
    timeKey != null &&
    !availability.loading &&
    !availability.error &&
    (!times.includes(timeKey) || reserved.has(slotId(dateKey, timeKey)));
  const unavailable = reserved.has(slotId(dateKey, timeKey)) ? conflict : "تغيّر التوفر. اختر موعداً متاحاً.";
  function update(fields) {
    setError("");
    setForm((old) => ({ ...old, ...fields }));
  }
  const selectDay = useCallback((key) => {
    setError("");
    setForm((old) => ({ ...old, dateKey: key, timeKey: null }));
  }, []);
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
      setError(
        /^[\u0600-\u06ff]/.test(e.message) ? e.message : "تعذر إرسال الطلب. تحقق من الاتصال وتوفّر الموعد.",
      );
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <View style={styles.stack} pointerEvents={busy ? "none" : "auto"}>
      <View style={styles.row}>
        <ClinicTitle clinic={clinic} />
      </View>
      {(pets.loading || pets.error || selectablePets.length > 0 || !!petId) && (
        <>
          <Copy bold>اختر من حيواناتي (اختياري)</Copy>
          <Feedback source={pets} />
          <Strip>
            {petId && !selectablePets.some((p) => p.id === petId) && (
              <Chip label="إلغاء اختيار الحيوان" onPress={() => update({ petId: null })} />
            )}
            {selectablePets.map((p) => (
              <View key={p.id} style={styles.row}>
                <Photo uri={petImageUri(p)} pet />
                <Chip
                  label={p.name + " · " + p.species}
                  selected={petId === p.id}
                  onPress={() => update({ petId: petId === p.id ? null : p.id })}
                />
              </View>
            ))}
          </Strip>
        </>
      )}
      <Copy bold>سبب الزيارة</Copy>
      <View style={[styles.row, { flexWrap: "wrap" }]}>
        {[...new Set([...clinic.services, "أخرى"])].map((s) => (
          <Chip key={s} label={s} selected={reason === s} onPress={() => update({ reason: s })} />
        ))}
      </View>
      {reason === "أخرى" && (
        <FormInput
          label="وضّح السبب"
          maxLength={120}
          value={form.custom}
          onChangeText={(custom) => update({ custom })}
        />
      )}
      <Copy bold>تاريخ الموعد</Copy>
      <BookingCalendar now={now} clinic={clinic} selected={dateKey} onChange={selectDay} />
      <Copy bold>وقت الموعد (بتوقيت عمّان)</Copy>
      <Feedback
        source={availability}
        empty={!dateKey ? "اختر اليوم لعرض الأوقات." : !times.length && "لا توجد أوقات متاحة لهذا اليوم."}
      />
      {!availability.loading && !availability.error && (
        <View style={[styles.row, { flexWrap: "wrap" }]}>
          {times.map((m) => {
            const booked = reserved.has(slotId(dateKey, m));
            const selected = !booked && m === timeKey;
            return (
              <Pressable
                key={m}
                accessibilityRole="button"
                disabled={booked}
                accessibilityState={{ selected, disabled: booked }}
                onPress={() => update({ timeKey: m })}
                style={[
                  styles.tab,
                  {
                    minWidth: 88,
                    minHeight: 56,
                    borderRadius: 14,
                    backgroundColor: booked ? "#e4e4e1" : selected ? colors.green : colors.sageTint,
                  },
                ]}
              >
                <Copy bold style={[styles.center, selected && styles.white]}>
                  {timeLabel(m)}
                </Copy>
                {booked && <Copy style={[styles.center, styles.muted, { fontSize: 13 }]}>محجوز</Copy>}
              </Pressable>
            );
          })}
        </View>
      )}
      <FormInput
        label="رقم الواتساب"
        keyboardType="phone-pad"
        value={form.phone}
        onChangeText={(phone) => update({ phone })}
      />
      <Copy style={[styles.muted, { fontSize: 13 }]}>أدخل رقم واتساب أردني يبدأ بـ 077 أو 078 أو 079</Copy>
      <FormInput
        label="ملاحظات إضافية (اختياري)"
        multiline
        maxLength={500}
        value={form.notes}
        onChangeText={(notes) => update({ notes })}
      />
      {!busy && (!!error || stale) && <Copy style={styles.error}>{error || unavailable}</Copy>}
      <Button
        label={busy ? "جارٍ الإرسال…" : "إرسال طلب الحجز"}
        onPress={submit}
        disabled={busy || stale || availability.loading || availability.error}
      />
    </View>
  );
}
