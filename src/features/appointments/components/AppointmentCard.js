import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { useRef, useState } from "react";
import { Alert, Platform, Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { db } from "../../../config/firebase";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { changeBooking } from "../services/bookings";
import { dateLabel, labels, overdue, timeLabel, transitions } from "../utils/schedule";
import { Photo } from "./Controls";

const actions = { accepted: "قبول", rejected: "رفض", cancelled: "إلغاء الموعد", completed: "إكمال الموعد" };

export function AppointmentActions({ item, source, now }) {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const allowed = transitions(item, source.vet, now).filter(next => !["accepted","completed"].includes(next) || source.verified);
  async function apply(status) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await changeBooking(db, source.uid, item.id, status);
    } catch {
      Alert.alert("تعذّر تحديث الموعد", "تحقق من الاتصال وحالة الموعد ثم حاول مجدداً.");
      source.retry();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function choose(status) {
    if (!["cancelled", "rejected"].includes(status)) return apply(status);
    const prompt = status === "cancelled" ? "هل تريد إلغاء الموعد؟" : "هل تريد رفض طلب الحجز؟";
    if (Platform.OS === "web") {
      if (window.confirm(prompt)) apply(status);
    } else Alert.alert(prompt, undefined, [
      { text: "تراجع", style: "cancel" },
      { text: actions[status], style: "destructive", onPress: () => apply(status) },
    ]);
  }
  const blocked=source.vet && !source.verified && transitions(item,true,now).some(s=>["accepted","completed"].includes(s));
  if (!allowed.length && !blocked) return null;
  return <>
    {blocked && <Copy style={styles.muted}>{source.blocked}</Copy>}
    {blocked && source.retryPermission && <Button label="إعادة المحاولة" onPress={source.retryPermission}/>}
    <View style={styles.row}>
    {allowed.map(status => <Button key={status} label={actions[status]} disabled={busy}
      tone={["cancelled", "rejected"].includes(status) ? "gold" : "green"}
      style={styles.fill} onPress={() => choose(status)} />)}
  </View></>;
}

export function AppointmentInfo({ item, vet, now }) {
  const pet = item.petSnapshot;
  const late = overdue(item, now);
  return <>
    <View style={styles.row}>
      <View style={styles.fill}>
        <Copy bold style={{ fontSize: 18 }}>{vet ? item.ownerName : item.clinicName}</Copy>
        {!vet && <Copy style={styles.muted}>د. {item.veterinarianName}</Copy>}
        <Copy>{pet ? pet.name + " (" + pet.species + ") · " : ""}{item.visitReason}</Copy>
      </View>
      <Photo pet={vet} uri={vet ? pet?.imageUrl : item.clinicImageUrl} />
    </View>
    <View style={[styles.row, { flexWrap: "wrap", justifyContent: "space-between" }]}>
      <View style={{ flexShrink: 1 }}>
        <Copy bold style={styles.heading}>{timeLabel(item.timeKey)}</Copy>
        <Copy style={[styles.muted, { fontSize: 14 }]}>{dateLabel(item.dateKey)}</Copy>
      </View>
      <Copy style={{ fontSize: 13, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 14, maxWidth: "100%",
        backgroundColor: item.status === "pending" || late ? colors.goldTint : colors.sageTint,
        color: late || ["cancelled", "rejected"].includes(item.status) ? colors.red : colors.ink }}>
        {labels[item.status]}{late ? " · مضى الوقت" : ""}
      </Copy>
    </View>
  </>;
}

export default function AppointmentCard({ item, source, now, compact }) {
  const surface = useServiceTheme();
  const navigation = useNavigation();
  return <View style={[styles.card, styles.rtl, surface.card, { gap: 9 }]}>
    <Pressable accessibilityRole="button" style={styles.stack}
      onPress={() => navigation.navigate("AppointmentDetails", { id: item.id })}>
      <AppointmentInfo item={item} vet={source.vet} now={now} />
      {!compact && <Copy style={{ color: colors.green, fontSize: 14 }}>عرض التفاصيل</Copy>}
    </Pressable>
    {source.vet && (!compact || item.status === "pending" || overdue(item,now)) &&
      <AppointmentActions item={item} source={source} now={now} />}
  </View>;
}
