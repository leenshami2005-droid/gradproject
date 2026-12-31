import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { useBookings, useClock } from "../../appointments/services/useAppointments";
import { Feedback } from "../../appointments/components/Controls";
import { useNavigation } from "@react-navigation/native";
import { petTasks, dateLabel, timeLabel } from "../../appointments/utils/schedule";
import { useEffect, useState } from "react";
import { ActivityIndicator, AppState, Pressable, View } from "react-native";
import BaseCard from "../../../shared/components/BaseCard";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { watchHealth } from "../services/healthService";
import { displayDate, dueLabel, history, labels, sections, statuses, upcoming } from "../utils/health";
import HealthModal from "./HealthModal";

const tones = { متأخر: colors.red, اليوم: colors.green, "غداً": colors.gold, قادم: colors.sageTint };

export default function PetHealth({ petId }) {
  const surface = useServiceTheme();
  const navigation = useNavigation();
  const bookings = useBookings({ petId });
  const clock = useClock();
  const [groups, setGroups] = useState({});
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const refresh = () => setNow(new Date());
    const subscription = AppState.addEventListener("change", refresh);
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timer = setTimeout(refresh, midnight - Date.now() + 100);
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [now]);

  useEffect(() => watchHealth(petId,
    (kind, rows) => setGroups(previous => ({ ...previous, [kind]: rows })),
    () => setFailed(true)), [petId, attempt]);

  if (failed) return <BaseCard>
    <Copy style={styles.error}>تعذر تحميل السجل الصحي.</Copy>
    <Button label="إعادة المحاولة" onPress={() => {
      setGroups({});
      setFailed(false);
      setAttempt(attempt + 1);
    }} />
  </BaseCard>;
  if (Object.keys(groups).length !== Object.keys(sections).length) return <ActivityIndicator color={colors.green} />;

  return <>
    {Object.entries(sections).map(([kind, spec]) => {
      const items = kind === "appointments" ? petTasks(upcoming(groups), bookings.rows, petId, clock)
        : history(kind, groups[kind]).map(record => ({ kind, record }));
      return <View key={kind} style={{ gap: 12 }}>
        <View style={styles.row}>
          <Copy bold style={[styles.heading, styles.fill]}>{spec.heading}</Copy>
          <Button label={"+ " + spec.add} style={{ maxWidth: "48%", minHeight: 44 }} onPress={() => setDialog({ kind, mode: "add" })} />
        </View>
        {kind === "appointments" && <Feedback source={bookings} />}
        {!items.length && (kind !== "appointments" || (!bookings.loading && !bookings.error)) && <BaseCard><Copy style={styles.muted}>{spec.empty}</Copy></BaseCard>}
        {items.map(item => item.kind === "clinic"
          ? <Pressable accessibilityRole="button" key={"clinic" + item.record.id} style={[styles.card, surface.card]}
              onPress={() => navigation.navigate("AppointmentDetails", { id: item.record.id })}>
              <Copy bold>موعد عيادة · {item.record.clinicName}</Copy>
              <Copy>{dateLabel(item.record.dateKey)} · {timeLabel(item.record.timeKey)}</Copy>
            </Pressable>
          : <HealthCard key={item.kind + item.record.id} {...item} now={now}
          open={mode => setDialog({ ...item, mode })} />)}
      </View>;
    })}
    {dialog && <HealthModal petId={petId} {...dialog} close={() => setDialog(null)} />}
  </>;
}

function HealthCard({ kind, record, due, now, open }) {
  const spec = sections[kind];
  const tag = due && dueLabel(due, now);
  const next = record[spec.next];
  return <BaseCard>
    <Pressable onPress={() => open("view")}>
      <View style={styles.row}>
        <Copy bold numberOfLines={2} style={styles.fill}>{spec.icon} {record[spec.name]}</Copy>
        <View style={[styles.pill, { maxWidth: "48%" }]}>
          <Copy>{due ? spec.type : statuses[record.status] || "تطعيم"}</Copy>
        </View>
      </View>
      <View style={styles.row}>
        <Copy style={[styles.muted, styles.fill]}>{displayDate(due || record[spec.date])} {record.appointmentTime}</Copy>
        {due && <View style={[styles.pill, { backgroundColor: tones[tag] }]}>
          <Copy bold style={["متأخر", "اليوم"].includes(tag) && styles.white}>{tag}</Copy>
        </View>}
      </View>
      {!due && next && <Copy>{labels(kind)[spec.next]} • {displayDate(next)} {record.reminderStatus === "completed" && "✓"}</Copy>}
      {!due && !!record.treatment && <Copy numberOfLines={2}>العلاج • {record.treatment}</Copy>}
      {!!record.clinicName && <Copy numberOfLines={1}>{record.clinicName}</Copy>}
      {!due && !!record.notes && <Copy numberOfLines={2} style={styles.muted}>{record.notes}</Copy>}
    </Pressable>
    <View style={styles.row}>
      <Pressable style={[styles.tab, styles.fill]} onPress={() => open("view")}>
        <Copy bold>التفاصيل</Copy>
      </Pressable>
      {due && <Button label="إتمام" tone="gold" style={styles.fill} onPress={() => open("complete")} />}
    </View>
  </BaseCard>;
}
