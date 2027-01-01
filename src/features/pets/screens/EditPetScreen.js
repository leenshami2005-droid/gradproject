import useReturnAfterSave from "../../../shared/hooks/useReturnAfterSave";
import { useContext, useState } from "react";
import { Modal, View , Alert } from "react-native";
import BaseCard from "../../../shared/components/BaseCard";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import EmptyState from "../../../shared/components/EmptyState";
import PetForm from "../components/PetForm";
import PetPage from "../components/PetPage";
import { PetsContext } from "../context/PetsContext";
import { styles } from "../../../shared/theme/rifqTheme";

export default function EditPetScreen({ navigation, route }) {
  const returnAfterSave = useReturnAfterSave(navigation);
  const context = useContext(PetsContext);
const { state, editpet, deletepet } = context;


 const { petId } = route.params ?? {};
  const pet = petId ? state.pets.find((pet) => pet.id === petId) : undefined;
  const [confirm, setConfirm] = useState(false);
const [loading, setLoading] = useState(false);
  async function handleSubmit(petData) {
    let saved;
    try {
      saved = await editpet(petId, petData);
    } catch {
      return false;
    }

    returnAfterSave(saved === true);
    return saved === true;
  }

  async function handleConfirmDelete() {
    try {
      setLoading(true);
      const deleted = await deletepet(petId);
      setConfirm(false);
      if (deleted) navigation.pop(2);
      else Alert.alert("حدث خطأ أثناء حذف الحيوان. أعد محاولة الحذف لإكمال إزالة السجلات.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <PetPage title="تعديل حيوان" onBack={navigation.goBack}>
      {pet ? (
          <PetForm key={pet.id} pet={pet} onSubmit={handleSubmit}
            onDelete={() => setConfirm(true)} />
      ) : <EmptyState message="هذا الحيوان غير موجود." />}
      <ConfirmModal visible={confirm} title="هل أنت متأكد؟" message="سيُحذف الحيوان وسجله الصحي وتطعيماته ومواعيده."
        busy={loading} onConfirm={handleConfirmDelete} onCancel={() => setConfirm(false)} />
    </PetPage>
  );
}

function ConfirmModal({ visible, title, message, busy, error, onConfirm, onCancel }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={busy ? undefined : onCancel}>
      <View style={styles.overlay}>
        <BaseCard style={styles.dialog}>
          <Copy bold style={styles.heading}>{title}</Copy>
          <Copy>{message}</Copy>
          {error && <Copy style={styles.error}>{error}</Copy>}
          <Button label={busy ? "جارٍ الحذف…" : "نعم، حذف"} tone="red" onPress={onConfirm} disabled={busy} />
          <Button label="إلغاء" onPress={onCancel} disabled={busy} />
        </BaseCard>
      </View>
    </Modal>
  );
}
