import { useState } from "react";
import { petImageUri } from "../utils/petPayload";
import { Image, Platform, Pressable, StyleSheet, View } from "react-native";
import Badge from "../../../shared/components/Badge";
import BaseCard from "../../../shared/components/BaseCard";
import Copy from "../../../shared/components/Copy";
import { genders } from "../data/mockData";
import { formatPetAge } from "../utils/formatPetAge";
import { styles } from "../../../shared/theme/rifqTheme";
export default function PetCard({ pet, detailed = false  , onPress  }) {
  const imageUri = petImageUri(pet);
  const [failedUri, setFailedUri] = useState(null);

  const card = (
    <BaseCard style={[styles.row, styles.elevated, cardStyles.layout]}>
      <View style={styles.petImage}>
        {imageUri && imageUri !== failedUri ? (
          <Image source={{ uri: imageUri }} resizeMode="cover" style={styles.image}
            onError={() => setFailedUri(imageUri)} />
        ) : <Copy style={styles.title}>🐾</Copy>}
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
  return  onPress ? <Pressable onPress={onPress}>{card}</Pressable> :card ;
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
