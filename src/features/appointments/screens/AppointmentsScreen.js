import { useState } from "react";
import { View } from "react-native";
import BookingCalendar from "../components/BookingCalendar";
import VetPage from "../../veterinarian/components/VetPage";
import AppointmentCard from "../components/AppointmentCard";
import { Chip, Feedback, Strip } from "../components/Controls";
import { useBookings, useClock } from "../services/useAppointments";
import { dateKey, dateLabel, scopedBookings } from "../utils/schedule";

export default function AppointmentsScreen({ navigation, route }) {
  const source = useBookings();
  const now = useClock();
  const initial = route?.params?.filter;
  const [filter, select] = useState(initial === "today" ? "confirmed" : initial || "pending");
  const [scope, setScope] = useState(initial === "today" ? "today" : null);
  const [picking, pick] = useState(false);
  const day = scope === "today" ? dateKey(now) : scope;
  const groups = scopedBookings(source.rows, now, day);
  const labels = {
    pending: source.vet ? "الطلبات الجديدة" : "بانتظار الموافقة",
    ...(source.vet ? { confirmed: "المؤكدة" } : {}),
    accepted: "القادمة",
    overdue: "مضى وقتها",
    completed: "المكتملة",
    cancelled: "الملغاة والمرفوضة",
  };
  const rows = groups[filter];
  const empty =
    day === dateKey(now) && !source.rows.some((a) => a.dateKey === day)
      ? "لا توجد مواعيد لهذا اليوم"
      : filter === "pending" && source.vet
        ? "لا توجد طلبات حجز جديدة"
        : filter === "completed"
          ? "لا توجد مواعيد مكتملة"
          : "لا توجد مواعيد ضمن هذا الاختيار.";
  return (
    <VetPage arabic title={source.vet ? "إدارة المواعيد" : "حجوزاتي"} onBack={navigation.goBack}>
      {source.vet && (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip
              label="كل الأيام"
              selected={!day}
              onPress={() => {
                setScope(null);
                pick(false);
              }}
            />
            <Chip
              label="اليوم"
              selected={scope === "today"}
              onPress={() => {
                setScope("today");
                pick(false);
              }}
            />
            <Chip
              label={typeof scope === "number" ? dateLabel(scope) : "اختر التاريخ"}
              selected={picking || typeof scope === "number"}
              onPress={() => pick(!picking)}
            />
          </View>
          {picking && (
            <BookingCalendar
              history
              now={now}
              selected={day || dateKey(now)}
              onChange={(key) => {
                setScope(key);
                pick(false);
              }}
            />
          )}
        </>
      )}
      <Strip>
        {Object.entries(labels).map(([key, label]) => (
          <Chip
            key={key}
            label={label + " (" + (source.loading || source.error ? "—" : groups[key].length) + ")"}
            selected={key === filter}
            onPress={() => select(key)}
          />
        ))}
      </Strip>
      <Feedback source={source} empty={!rows.length && empty} />
      {rows.map((item) => (
        <AppointmentCard key={item.id} item={item} source={source} now={now} />
      ))}
    </VetPage>
  );
}
