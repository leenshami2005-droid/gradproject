import { useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FilterTabs from "../../../shared/components/FilterTabs";
import FormInput from "../../../shared/components/FormInput";
import ImagePickerField from "../../../shared/components/ImagePickerField";
import { petImageUri } from "../utils/petPayload";
import { ImageUploadError, resolveImageForSave } from "../../../shared/services/cloudinaryImageService";
import { genders } from "../data/mockData";
import { displayPetBirthDate, parsePetBirthDate } from "../utils/petBirthDate";
import { colors, styles } from "../../../shared/theme/rifqTheme";

const ageOptions = [
  { id: "birthDate", label: "تاريخ الميلاد" },
  { id: "estimatedAge", label: "عمر تقريبي" },
];

export default function PetForm({ pet, onDelete , onSubmit }) {
  const [name, setName] = useState(pet?.name ?? "");
  const [species, setSpecies] = useState(pet?.species ?? "");
  const [breed, setBreed] = useState(pet?.breed ?? "");
  const [gender, setGender] = useState(pet?.gender ?? "");
  const [birthDate, setBirthDate] = useState(() => displayPetBirthDate(pet?.birthDate));
  const [estimatedAge, setEstimatedAge] = useState(pet?.estimatedAge ?? "");
  const [weight, setWeight] = useState(pet?.weight ?? "");
  const [health, setHealth] = useState(pet?.health ?? "");
  const [ageType, setAgeType] = useState(pet?.birthDate ? "birthDate" : "estimatedAge");
  const initialImage = petImageUri(pet);
  const [imageUri, setImageUri] = useState(initialImage);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submitting = useRef(false);

  async function handleSave() {
    if (submitting.current || !onSubmit) return;
    setError("");

    if (!name.trim() || !species.trim()) {
      setError("يرجى إدخال اسم الحيوان ونوعه");
      return;
    }

    const birth = ageType === "birthDate" ? parsePetBirthDate(birthDate) : null;
    if (ageType === "birthDate" && !birth) {
      setError("يرجى إدخال تاريخ ميلاد صحيح وغير مستقبلي (DD-MM-YYYY).");
      return;
    }

    const petData = {
      name,
      species,
      breed,
      gender,
      birthDate: birth ? birth.toISOString().slice(0, 10) : "",
      estimatedAge: ageType === "estimatedAge" ? estimatedAge : "",
      weight,
      health,
    };

    submitting.current = true;
    setSaving(true);
    const saveError = pet
      ? "تعذّر حفظ تعديلات الحيوان. يرجى المحاولة مرة أخرى."
      : "تعذّرت إضافة الحيوان. يرجى المحاولة مرة أخرى.";
    let stage = "image";
    try {
      const references = pet && imageUri === initialImage
        ? {}
        : await resolveImageForSave(imageUri);
      stage = "submit";
      if (await onSubmit({ ...petData, ...references }) === false) {
        setError(saveError);
      }
    } catch (error) {
      console.error("Pet form failed", { stage, code: error?.code, message: error?.message });
      setError(error instanceof ImageUploadError ? error.message : saveError);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <View style={styles.stack}>
      <ImagePickerField value={imageUri} onChange={setImageUri} disabled={saving}
        previewStyle={[formStyles.photo, pet && formStyles.editPhoto]}>
        <Copy style={styles.heading}>📷</Copy>
        <Copy bold style={styles.center}>إضافة صورة</Copy>
      </ImagePickerField>
      <FormInput label="الاسم" value={name} onChangeText={setName} placeholder="اسم الأليف" maxLength={60} />
      <FormInput label="النوع" value={species} onChangeText={setSpecies} placeholder="مثلاً: قط، كلب" maxLength={60} />
      <FormInput label="السلالة" value={breed} onChangeText={setBreed} placeholder="مثلاً: شيرازي، هاسكي" maxLength={60} />
      <View>
        <Copy bold>الجنس</Copy>
        <FilterTabs options={genders} value={gender} onChange={setGender} />
      </View>
      <View style={{ gap: 5 }}>
        <Copy bold>العمر / تاريخ الميلاد</Copy>
        <FilterTabs options={ageOptions} value={ageType} onChange={setAgeType} />
        {ageType === "birthDate" ? (
          <FormInput label="تاريخ الميلاد" value={birthDate} onChangeText={setBirthDate}
            placeholder="DD-MM-YYYY" maxLength={10} autoCorrect={false} />
        ) : (
          <FormInput label="العمر التقريبي" value={estimatedAge} onChangeText={setEstimatedAge}
            placeholder="مثلاً: سنة ونصف" maxLength={60} />
        )}
      </View>
      <FormInput label="الوزن (كغ)" value={weight} onChangeText={setWeight}
        placeholder="الوزن بالكيلوغرام" keyboardType="decimal-pad" maxLength={10} />
      <FormInput label="الحالة الصحية" value={health} onChangeText={setHealth}
        placeholder="مثلاً: بصحة جيدة" maxLength={80} />


      {error ? <Copy style={styles.error}>{error}</Copy> : null}
      <Button label={pet ? "حفظ التعديلات" : "حفظ"} onPress={handleSave} disabled={saving || !onSubmit} />
      {onDelete && <Pressable disabled={saving} onPress={onDelete} style={formStyles.delete}>
        <Copy bold style={[styles.center, styles.error]}>حذف الحيوان</Copy>
      </Pressable>}
    </View>
  );
}

const formStyles = StyleSheet.create({
  photo: { width: 122, height: 122, alignSelf: "center", borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.green, borderRadius: 61, overflow: "hidden", justifyContent: "center", alignItems: "center", marginVertical: 4 },
  editPhoto: { borderRadius: 14, backgroundColor: colors.sageTint },
  delete: { minHeight: 44, justifyContent: "center" },
});
