import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import PetCard from "../../components/pets/PetCard";
import PetPage from "../../components/pets/PetPage";
import { mockPets } from "../../features/pets/mockData";
import { useContext  ,useCallback} from "react";
import { PetsContext } from "../../context/petscontext";
import { useFocusEffect } from "@react-navigation/native";

export default function MyPetsScreen({ navigation }) {
const { state, getPets } = useContext(PetsContext);
useFocusEffect(
  useCallback(() => {
    getPets();
  }, [getPets])
);
const pets = state.pets;

  return (
    <PetPage title="حيواناتي" onBack={navigation.goBack} hideLogo>
      {pets.length === 0 && <EmptyState message="لم تضف أي حيوان أليف بعد." />}
      {pets.map((pet) => <PetCard key={pet.id} pet={pet}
        onPress={() => navigation.navigate("PetDetails", { petId: pet.id })} />)}
      <Button label="＋ إضافة حيوان" onPress={() => navigation.navigate("AddPet")} />
    </PetPage>
  );
}
