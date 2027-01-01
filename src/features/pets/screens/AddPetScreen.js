import useReturnAfterSave from "../../../shared/hooks/useReturnAfterSave";
import PetForm from "../components/PetForm";
import PetPage from "../components/PetPage";
import { useContext } from "react";
import { PetsContext } from "../context/PetsContext";

export default function AddPetScreen({ navigation }) {
  const returnAfterSave = useReturnAfterSave(navigation);
  
  const { addpet } = useContext(PetsContext);

  async function handleSubmit(petData) {
    const saved = await addpet(petData);
    returnAfterSave(saved);
    return saved;
  }

  return (
    <PetPage title="إضافة حيوان" onBack={navigation.goBack} hideLogo>
      <PetForm onSubmit={handleSubmit} />
    </PetPage>
  );
}
