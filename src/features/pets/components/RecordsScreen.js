import { useState } from "react";
import { View } from "react-native";
import Badge from "../../../shared/components/Badge";
import BaseCard from "../../../shared/components/BaseCard";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import EmptyState from "../../../shared/components/EmptyState";
import FilterTabs from "../../../shared/components/FilterTabs";
import PetPage from "./PetPage";
import RecordForm from "./RecordForm";
import { categories, mockHealthRecords, mockPets, mockVaccinations, vaccineStatuses } from "../data/mockData";
import { styles } from "../../../shared/theme/rifqTheme";

const filters = [{ id: "all", label: "الكل" }, ...categories];

export default function RecordsScreen({ navigation, route, vaccine = false }) {
  const { petId } = route.params ?? {};
  const pet = mockPets.find((pet) => pet.id === petId);
  const [filter, setFilter] = useState("all");
  const [adding, setAdding] = useState(false);
  const collection = vaccine ? mockVaccinations : mockHealthRecords;
  const records = collection[petId] ?? [];
  const addTitle = vaccine ? "إضافة تطعيم" : "إضافة سجل";

  return (
    <PetPage title={adding ? addTitle : vaccine ? "المطاعيم" : "السجل الصحي"}
      onBack={adding ? () => setAdding(false) : navigation.goBack}>
      {!pet ? <EmptyState message="هذا الحيوان غير موجود." /> : adding ? (
        <BaseCard>
          <RecordForm vaccine={vaccine} onCancel={() => setAdding(false)} />
        </BaseCard>
      ) : <>
        {!vaccine && <FilterTabs options={filters} value={filter} onChange={setFilter} />}
        {records.length === 0 && <EmptyState icon={vaccine ? "💉" : "✚"}
          message={vaccine ? "لم تُضف أي تطعيمات بعد." : filter === "all" ? "لم تُضف أي سجلات صحية بعد." : "لا توجد سجلات في هذه الفئة."} />}
        {records.map((entry) => {
          const badge = vaccine ? vaccineStatuses.find(({ id }) => id === entry.status) : categories.find(({ id }) => id === entry.category);
          return <RecordCard key={entry.id} title={entry.title} date={entry.date} description={entry.description}
            datePrefix={vaccine ? "تاريخ التطعيم: " : ""} badge={badge} icon={vaccine ? "💉" : badge.icon}
            nextDose={entry.nextDose} vaccine={vaccine} />;
        })}
        <Button label={"＋ " + addTitle} onPress={() => setAdding(true)} />
      </>}
    </PetPage>
  );
}

function RecordCard({ title, date, datePrefix = "", description, badge, icon, nextDose, vaccine }) {
  return (
    <BaseCard>
      <View style={styles.row}>
        <Copy bold style={[styles.heading, styles.fill]}>{title}</Copy>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </View>
      <Copy style={styles.muted}>{datePrefix}{date || "—"}</Copy>
      {vaccine && <Copy style={styles.muted}>الجرعة التالية: {nextDose || "—"}</Copy>}
      <Copy style={styles.description}>{icon} {vaccine ? "ملاحظات: " : ""}{description || "—"}</Copy>
    </BaseCard>
  );
}
