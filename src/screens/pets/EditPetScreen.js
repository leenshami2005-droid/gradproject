import { useContext, useState } from "react";
import { Modal, View , Alert } from "react-native";
import BaseCard from "../../components/common/BaseCard";
import Button from "../../components/common/Button";
import Copy from "../../components/common/Copy";
import EmptyState from "../../components/common/EmptyState";
import PetForm from "../../components/pets/PetForm";
import PetPage from "../../components/pets/PetPage";
import { PetsContext } from "../../context/petscontext";
import { styles } from "../../theme/petsTheme";

export default function EditPetScreen({ navigation, route }) {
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

    if (saved === true && navigation.isFocused()) {
      navigation.goBack();
    }
    return saved === true;
  }

  async function handleConfirmDelete() {
   try{
    setLoading(true);
    

     const deleted = await deletepet(petId);

    if (deleted) {
        setConfirm(false);
        navigation.pop(2);
    }
  }
    catch (err){
        setConfirm(false);
        Alert.alert("حدث خطأ أثناء حذف الحيوان. يرجى المحاولة مرة أخرى.");
    }
    finally {
        setLoading(false);
    }
}
  return (
    <PetPage title="تعديل حيوان" onBack={navigation.goBack}>
      {pet ? (
        <BaseCard style={styles.elevated}>
          <PetForm key={pet.id} pet={pet} onSubmit={handleSubmit}
            onDelete={() => setConfirm(true)} />
        </BaseCard>
      ) : <EmptyState message="هذا الحيوان غير موجود." />}
      <ConfirmModal visible={confirm} title="هل أنت متأكد؟" message="سيُحذف الحيوان وسجله الصحي وتطعيماته."
        onConfirm={handleConfirmDelete} onCancel={() => setConfirm(false)} />
    </PetPage>
  );
}

function ConfirmModal({ visible, title, message, busy, error, onConfirm, onCancel }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={busy ? undefined : onCancel}>
      <View style={styles.overlay}>
        <BaseCard style={styles.dialog}>
          <Copy bold style={[styles.heading, styles.center]}>{title}</Copy>
          <Copy style={styles.center}>{message}</Copy>
          {error && <Copy style={styles.error}>{error}</Copy>}
          <Button label={loading ? "جارٍ الحذف…" : "نعم، حذف"} tone="red" onPress={onConfirm} disabled={loading} />
          <Button label="إلغاء" onPress={onCancel} disabled={loading} />
        </BaseCard>
      </View>
    </Modal>
  );
}
