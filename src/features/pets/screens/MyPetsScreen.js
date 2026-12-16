import Button from "../../../shared/components/Button";
import EmptyState from "../../../shared/components/EmptyState";
import PetCard from "../components/PetCard";
import PetPage from "../components/PetPage";
import { mockPets } from "../data/mockData";
import { useContext  ,useCallback} from "react";
import { PetsContext } from "../context/PetsContext";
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
