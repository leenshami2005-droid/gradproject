import { View } from "react-native";
import BaseCard from "../../components/common/BaseCard";
import Button from "../../components/common/Button";
import Copy from "../../components/common/Copy";
import EmptyState from "../../components/common/EmptyState";
import PetCard from "../../components/pets/PetCard";
import PetPage from "../../components/pets/PetPage";
import { mockPets, mockUpcomingDoses } from "../../features/pets/mockData";
import { colors, styles } from "../../theme/petsTheme";
import { PetsContext } from "../../context/petscontext";
import { useContext } from "react";


export default function PetDetailsScreen({ navigation, route }) {
  const {state} = useContext(PetsContext)
  const pets = state.pets
  const { petId } = route.params ?? {};
  const pet = pets.find((pet) => pet.id === petId);
  const doses = mockUpcomingDoses[petId] ?? [];

  return (
    <PetPage title="تفاصيل الحيوان" onBack={navigation.goBack}
      action={pet && <Button label="تعديل" tone="gold" onPress={() => navigation.navigate("EditPet", { petId })} />}>
      {pet ? <>
        <PetCard pet={pet} detailed />
        <View style={styles.row}>
          <Button style={styles.fill} label="✚ السجل الصحي" onPress={() => navigation.navigate("HealthRecords", { petId })} />
          <Button style={styles.fill} label="المطاعيم" tone="gold" onPress={() => navigation.navigate("Vaccinations", { petId })} />
        </View>
        <Copy bold style={styles.heading}>المهام القادمة</Copy>
        <EmptyState message="لا توجد مواعيد بيطرية مؤكدة." icon="▦" />
        {doses.length === 0 && <EmptyState message="لا توجد جرعات تطعيم قادمة." icon="💉" />}
        {doses.map(({ id, date, title }) => <UpcomingTaskCard key={id} date={date} detail={title}
          vaccine title="جرعة التطعيم القادمة" />)}
      </> : <EmptyState message="هذا الحيوان غير موجود." />}
    </PetPage>
  );
}

function UpcomingTaskCard({ title, detail, date, vaccine }) {
  return (
    <BaseCard style={[styles.row, { backgroundColor: vaccine ? colors.goldTint : colors.sageTint, borderColor: vaccine ? colors.gold : colors.green }]}>
      <Copy style={styles.heading}>{vaccine ? "💉" : "▦"}</Copy>
      <View style={styles.fill}><Copy bold>{title}</Copy><Copy>{detail}</Copy></View>
      <Copy style={styles.muted}>{date}</Copy>
    </BaseCard>
  );
}
