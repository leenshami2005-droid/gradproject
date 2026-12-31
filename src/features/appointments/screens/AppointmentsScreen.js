import { useState } from "react";
import VetPage from "../../veterinarian/components/VetPage";
import AppointmentCard from "../components/AppointmentCard";
import { Chip, Feedback, Strip } from "../components/Controls";
import { useBookings, useClock } from "../services/useAppointments";
import { calendar, dateLabel, groupBookings } from "../utils/schedule";

export default function AppointmentsScreen({ navigation }) {
  const source = useBookings();
  const now = useClock();
  const [filter, select] = useState("pending");
  const [day, setDay] = useState(null);
  const groups = groupBookings(source.rows, now);
  const labels = {
    pending: source.vet ? "الطلبات الجديدة" : "بانتظار الموافقة",
    accepted: "القادمة", overdue: "مضى وقتها", completed: "المكتملة", cancelled: "الملغاة والمرفوضة",
  };
  const dates = [...new Set([...calendar(now), ...source.rows.map(a => a.dateKey)])];
  const rows = groups[filter].filter(a => !day || day === a.dateKey);
  return <VetPage arabic title={source.vet ? "إدارة المواعيد" : "حجوزاتي"} onBack={navigation.goBack}>
    {source.vet && <Strip>
      <Chip label="كل الأيام" selected={!day} onPress={() => setDay(null)} />
      {dates.map(key => <Chip key={key} label={dateLabel(key)} selected={day === key} onPress={() => setDay(key)} />)}
    </Strip>}
    <Strip>{Object.entries(labels).map(([key, label]) =>
      <Chip key={key} label={label + " (" + groups[key].length + ")"} selected={key === filter} onPress={() => select(key)} />)}</Strip>
    <Feedback source={source} empty={!rows.length && "لا توجد مواعيد ضمن هذا الاختيار."} />
    {rows.map(item => <AppointmentCard key={item.id} item={item} source={source} now={now} />)}
  </VetPage>;
}
