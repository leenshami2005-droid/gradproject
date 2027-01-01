import useReturnAfterSave from "../../../shared/hooks/useReturnAfterSave";
import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { useContext, useRef, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import ImagePickerField from "../../../shared/components/ImagePickerField";
import { resolveImageForSave } from "../../../shared/services/cloudinaryImageService";
import { styles as theme } from "../../../shared/theme/rifqTheme";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { PetsContext } from "../../pets/context/PetsContext";
import { AdoptionContext } from "../context/AdoptionContext";
import { Choices, errorText, Page, ui } from "../components/AdoptionUI";
import { listingFields, petFields, species } from "../utils/adoption";

const fromPets = "اختيار من حيواناتي";
const manual = "إدخال بيانات حيوان آخر";
const blank = {
  name: "", type: "", gender: "", ageMonths: "", description: "", area: "", whatsappNumber: "",
  imageUrl: null, imagePublicId: null,
};

export default function AdoptionFormScreen({ navigation, route }) {
  const returnAfterSave = useReturnAfterSave(navigation);
  const surface = useServiceTheme();
  const id = route.params?.id;
  const uid = useContext(AuthContext).state.user?.uid;
  const { state, getPets } = useContext(PetsContext);
  const { saveListing } = useContext(AdoptionContext);
  const [mode, setMode] = useState("");
  const [petId, setPetId] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(route.params?.fields || blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const pets = state.pets.filter(pet => pet.ownerId === uid);
  const savingLock = useRef(false);

  async function chooseMode(value) {
    if (saving || loading || mode === value) return;
    setMode(value);
    setForm(blank);
    setPetId("");
    setError("");
    if (value === fromPets) {
      setLoading(true);
      const loaded = await getPets();
      setLoading(false);
      if (!loaded) setError("تعذر تحميل حيواناتك. يمكنك إدخال البيانات يدويًا.");
    }
  }

  function choosePet(pet) {
    if (saving) return;
    const fields = petFields(pet);
    setPetId(pet.id);
    setForm({ ...blank, ...fields });
    setError("");
  }

  function update(key, value) {
    setForm(previous => ({ ...previous, [key]: value }));
  }

  async function submit() {
    if (savingLock.current) return;
    savingLock.current = true;
    setSaving(true);
    setError("");
    try {
      listingFields(form);
      const image = await resolveImageForSave(form.imageUrl, form.imagePublicId);
      await saveListing({ ...form, ...image }, id);
      returnAfterSave();
    } catch (err) {
      setError(errorText(err));
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  return (
    <Page navigation={navigation} title={id ? "تعديل الإعلان" : "إضافة إعلان"}>
      {!id && <Choices options={[fromPets, manual]} selected={mode} onSelect={chooseMode} />}
      {loading && <ActivityIndicator />}
      {mode === fromPets && !loading && (
        <View style={theme.stack}>
          {!pets.length && !error && <Copy>لا توجد حيوانات مسجلة. اختر إدخال بيانات حيوان آخر.</Copy>}
          {pets.map(pet => (
            <Pressable key={pet.id} onPress={() => choosePet(pet)} style={[ui.card, surface.card, pet.id === petId && ui.gold]}>
              <Copy bold>{pet.name} · {pet.species}</Copy>
              {!!pet.estimatedAge && <Copy>{pet.estimatedAge}</Copy>}
            </Pressable>
          ))}
        </View>
      )}
      {(!!id || !!petId || mode === manual) && (
        <View style={[ui.card, surface.card]}>
          <ImagePickerField value={form.imageUrl} onChange={value => update("imageUrl", value)} disabled={saving} aspectRatio={1.8} />
          <FormInput label="اسم الحيوان" value={form.name} maxLength={60} onChangeText={text => update("name", text)} />
          <Copy bold>نوع الحيوان</Copy>
          <Choices options={species} selected={form.type} onSelect={value => update("type", value)} />
          <FormInput label="العمر بالأشهر" placeholder="0 لأقل من شهر" value={form.ageMonths}
            keyboardType="number-pad" onChangeText={text => update("ageMonths", text)} />
          <Copy bold>الجنس</Copy>
          <Choices options={["ذكر", "أنثى"]} selected={form.gender} onSelect={value => update("gender", value)} />
          <FormInput multiline label="الوصف" value={form.description} maxLength={600} onChangeText={text => update("description", text)} />
          <FormInput label="المنطقة" value={form.area} maxLength={100} onChangeText={text => update("area", text)} />
          <FormInput label="رقم الواتساب" value={form.whatsappNumber} keyboardType="phone-pad" onChangeText={text => update("whatsappNumber", text)} />
          <Copy style={theme.muted}>سيظهر رقمك للمستخدمين المسجّلين للتواصل بشأن التبني.</Copy>
          <Button disabled={saving} label={saving ? "جارٍ الحفظ…" : "حفظ الإعلان"} onPress={submit} />
        </View>
      )}
      {!!error && <Copy style={theme.error}>{error}</Copy>}
    </Page>
  );
}
