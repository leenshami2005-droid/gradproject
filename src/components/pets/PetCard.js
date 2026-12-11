import { Image, Platform, Pressable, StyleSheet, View } from "react-native";
import Badge from "../common/Badge";
import BaseCard from "../common/BaseCard";
import Copy from "../common/Copy";
import { genders } from "../../features/pets/mockData";
import { formatPetAge } from "../../features/pets/utils/formatPetAge";
import { styles } from "../../theme/petsTheme";
export default function PetCard({ pet, detailed = false  , onPress  }) {

    if (detailed) {
    console.log("Pet Data:", pet);
    console.log("Birth Date:", pet.birthDate);
    console.log("Estimated Age:", pet.estimatedAge);
    console.log("Formatted Age:", formatPetAge(pet));
  }


  const card = (
    <BaseCard style={[styles.row, styles.elevated, cardStyles.layout]}>
      <View style={styles.petImage}>
        {pet.image ? <Image accessibilityLabel={pet.name} source={{ uri: pet.image }} style={styles.image} /> : <Copy style={styles.title}>🐾</Copy>}
      </View>
      <View style={styles.fill}>
        <Copy bold style={styles.petName}>{pet.name}</Copy>
        <Copy>{detailed ? `النوع: ${pet.species}` : pet.species}</Copy>
        <Copy>{detailed ? `السلالة: ${pet.breed}` : pet.breed}</Copy>
        {detailed && <>
          <Copy>الجنس: {genders.find(({ id }) => id === pet.gender)?.label ?? "—"}</Copy>
          <Copy>العمر: {formatPetAge(pet)}</Copy>
          <Copy>الوزن: {pet.weight} كغ</Copy>
        </>}
        <View style={cardStyles.healthRow}>
          <Badge>{detailed ? `الحالة الصحية: ${pet.health}` : pet.health}</Badge>
        </View>
      </View>
    </BaseCard>
  );
  return  onPress ? <Pressable accessibilityRole="button" accessibilityLabel={pet.name} onPress={onPress}>{card}</Pressable> :card ;
}

const cardStyles = StyleSheet.create({
  layout: Platform.select({
    web: { writingDirection: "ltr" },
    default: { direction: "ltr" },
  }),
  healthRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
});
