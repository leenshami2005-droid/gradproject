export const statuses = {
  under_treatment: "قيد العلاج", recovered: "تم الشفاء", chronic: "حالة مزمنة",
};

export const sections = {
  appointments: {
    heading: "المواعيد والمهام القادمة", add: "إضافة موعد", icon: "▦", type: "موعد يدوي",
    empty: "لا توجد مواعيد أو مهام قادمة", name: "title", date: "appointmentDate",
    fields: { title: "عنوان الموعد", appointmentDate: "تاريخ الموعد", appointmentTime: "وقت الموعد" },
  },
  vaccinations: {
    heading: "التطعيمات", add: "إضافة تطعيم", icon: "💉", type: "تطعيم",
    empty: "لم تتم إضافة أي تطعيمات بعد", name: "vaccineName", date: "vaccinationDate", next: "nextVaccinationDate",
    fields: { vaccineName: "اسم المطعوم", vaccinationDate: "تاريخ أخذ المطعوم", nextVaccinationDate: "موعد الجرعة القادمة" },
  },
  medicalRecords: {
    heading: "الأمراض والسجل الصحي", add: "إضافة سجل صحي", icon: "✚", type: "مراجعة طبية",
    empty: "لم تتم إضافة أي سجلات صحية بعد", name: "conditionName", date: "diagnosisDate", next: "nextFollowUpDate",
    fields: { conditionName: "اسم المرض أو الحالة", diagnosisDate: "تاريخ التشخيص", status: "الحالة الصحية",
      symptoms: "الأعراض", treatment: "العلاج أو الأدوية", nextFollowUpDate: "موعد المراجعة القادمة" },
  },
};

export function labels(kind) {
  return { ...sections[kind].fields, clinicName: "اسم العيادة أو الطبيب", notes: "ملاحظات" };
}

// Calendar days are stored at UTC midnight. Only the device clock uses local components.
export function today(now = new Date()) {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function displayDate(date) {
  return date.toISOString().slice(0, 10).split("-").reverse().join("/");
}

export function dueLabel(date, now) {
  const days = (date - today(now)) / 86400000;
  return days < 0 ? "متأخر" : days === 0 ? "اليوم" : days === 1 ? "غداً" : "قادم";
}

export function history(kind, records) {
  const { date } = sections[kind];
  return [...records].sort((a, b) => b[date] - a[date]);
}

export function upcoming(groups) {
  return Object.entries(groups).flatMap(([kind, records]) => {
    const { date, next } = sections[kind];
    return records.filter(r => next ? r[next] && r.reminderStatus === "pending" : r.status === "upcoming")
      .map(record => ({ kind, record, due: record[next || date] }));
  }).sort((a, b) => a.due - b.due ||
    (a.record.appointmentTime || "").localeCompare(b.record.appointmentTime || ""));
}

function validDay(value) {
  return value instanceof Date && Number.isFinite(+value) && +value % 86400000 === 0
    && value.getUTCFullYear() >= 1 && value.getUTCFullYear() <= 9999;
}

export function prepare(kind, draft, original, now = new Date()) {
  const spec = sections[kind];
  const data = {};
  for (const key of Object.keys(labels(kind))) {
    data[key] = key.endsWith("Date") ? draft[key] ?? null : (draft[key] || "").trim();
  }
  const date = data[spec.date];
  const next = data[spec.next];
  if (!data[spec.name] || !validDay(date)) return { error: "أدخل الاسم أو العنوان واختر تاريخاً صحيحاً." };
  if (kind === "appointments") {
    const time = data.appointmentTime || null;
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { error: "أدخل الوقت مثل 14:30." };
    const changed = !original || +original.appointmentDate !== +date || time !== original.appointmentTime;
    const minutes = time && Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    if (changed && (date < today(now) || (+date === +today(now) && time && minutes < now.getHours() * 60 + now.getMinutes()))) {
      return { error: "اختر موعداً غير منقضٍ." };
    }
    return { data: { ...data, appointmentTime: time, type: "manual", status: "upcoming" } };
  }
  if (date > today(now)) return { error: "تاريخ التشخيص أو التطعيم لا يمكن أن يكون في المستقبل." };
  if (next !== null && !validDay(next)) return { error: "اختر تاريخاً صحيحاً للتذكير." };
  if (kind === "medicalRecords") {
    if (!Object.hasOwn(statuses, data.status)) return { error: "اختر الحالة الصحية." };
    if (next && next < date) return { error: "المراجعة لا تسبق التشخيص." };
  } else if (next && next <= date) return { error: "يجب أن تكون الجرعة القادمة بعد تاريخ التطعيم." };
  data.reminderStatus = !next ? null : original?.reminderStatus === "completed" &&
    +original[spec.next] === +next ? "completed" : "pending";
  return { data };
}
