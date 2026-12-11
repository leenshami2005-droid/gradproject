import PetForm from "../../components/pets/PetForm";
import PetPage from "../../components/pets/PetPage";
import { useContext } from "react";
import { PetsContext } from "../../context/petscontext";

export default function AddPetScreen({ navigation }) {
  
  const { addpet } = useContext(PetsContext);

  async function handleSubmit(petData) {
    const saved = await addpet(petData);
    if (saved && navigation.isFocused()) {
      navigation.goBack();
    }
    return saved;
  }

  return (
    <PetPage title="إضافة حيوان" onBack={navigation.goBack} hideLogo>
      <PetForm onSubmit={handleSubmit} />
    </PetPage>
  );
}
