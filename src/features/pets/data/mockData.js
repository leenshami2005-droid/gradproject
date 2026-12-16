export const categories = [
  { id: "disease", label: "الأمراض", icon: "♡", tone: "red" },
  { id: "allergy", label: "الحساسية", icon: "⚠", tone: "gold" },
  { id: "medication", label: "الأدوية", icon: "💊", tone: "green" },
  { id: "surgery", label: "العمليات", icon: "✚", tone: "red" },
  { id: "visit", label: "الزيارات البيطرية", icon: "▦", tone: "green" },
];

export const genders = [
  { id: "male", label: "ذكر" },
  { id: "female", label: "أنثى" },
];

export const vaccineStatuses = [
  { id: "complete", label: "مكتمل", tone: "green" },
  { id: "pending", label: "بانتظار جرعة", tone: "gold" },
];

// Preview values for the pet cards, details, and edit form.
export const mockPets = [
  {
    id: "cat",
    name: "بسبوس",
    species: "قط",
    breed: "بلدي",
    gender: "male",
    birthDate: "",
    estimatedAge: "سنة ونصف",
    weight: "4.5",
    health: "ممتاز",
  },
  {
    id: "dog",
    name: "توفي",
    species: "كلب",
    breed: "جولدن ريتريفر",
    gender: "female",
    birthDate: "2026-06-08",
    estimatedAge: "٦ أشهر",
    weight: "12",
    health: "بصحة جيدة",
  },
];

export const mockHealthRecords = {
  cat: [
    { id: "checkup", title: "فحص دوري", category: "visit", date: "01/12/2026", description: "الحالة مستقرة بعد الفحص." },
    { id: "allergy", title: "حساسية من الدجاج", category: "allergy", date: "15/10/2026", description: "تجنب الأطعمة التي تحتوي على الدواجن." },
    { id: "surgery", title: "عملية تعقيم", category: "surgery", date: "24/08/2026", description: "الحالة مستقرة، فحص بعد أسبوع." },
    { id: "medication", title: "مضاد حيوي", category: "medication", date: "05/08/2026", description: "جرعة مرتين يوميًا لمدة ٧ أيام." },
  ],
};

export const mockVaccinations = {
  cat: [
    { id: "rabies", title: "السعار", date: "19/12/2025", nextDose: "19/12/2026", status: "pending", description: "الجرعة السنوية التالية." },
    { id: "triple", title: "اللقاح الثلاثي", date: "01/12/2026", status: "complete", description: "تم أخذ اللقاح بنجاح." },
  ],
};

export const mockUpcomingDoses = {
  cat: [{ id: "rabies-dose", title: "السعار", date: "19/12/2026" }],
};
