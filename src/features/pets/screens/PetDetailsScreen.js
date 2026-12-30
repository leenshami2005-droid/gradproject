import { useContext } from "react";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import EmptyState from "../../../shared/components/EmptyState";
import { styles } from "../../../shared/theme/rifqTheme";
import PetCard from "../components/PetCard";
import PetPage from "../components/PetPage";
import PetHealth from "../components/PetHealth";
import { PetsContext } from "../context/PetsContext";

export default function PetDetailsScreen({ navigation, route }) {
  const { state } = useContext(PetsContext);
  const { petId } = route.params ?? {};
  const pet = state.pets.find(item => item.id === petId);

  return (
    <PetPage title="تفاصيل الحيوان" onBack={navigation.goBack}
      action={pet && <Button label="تعديل" tone="gold" onPress={() => navigation.navigate("EditPet", { petId })} />}>
      {pet ? <>
        <Copy bold style={styles.heading}>معلومات الحيوان الأساسية</Copy>
        <PetCard pet={pet} detailed />
        {pet.deletingHealth
          ? <Copy style={styles.error}>لم يكتمل الحذف. أعد الحذف من شاشة التعديل.</Copy>
          : <PetHealth key={petId} petId={petId} />}
      </> : <EmptyState message="هذا الحيوان غير موجود." />}
    </PetPage>
  );
}
