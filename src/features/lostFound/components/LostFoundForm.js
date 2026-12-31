import LocationPickerScreen from "../../sos/screens/LocationPickerScreen";
import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { useContext, useRef, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { PetsContext } from "../../pets/context/PetsContext";
import { displayPetBirthDate } from "../../pets/utils/petBirthDate";
import { LostFoundContext } from "../context/LostFoundContext";
import FormInput from "../../../shared/components/FormInput";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import ImagePickerField from "../../../shared/components/ImagePickerField";
import { resolveImageForSave } from "../../../shared/services/cloudinaryImageService";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { prepareReport } from "../utils/lostFound";

export default function LostFoundForm({ kind, report, onSaved }) {
  const surface = useServiceTheme();
  const { state, getPets } = useContext(PetsContext);
  const { createReport, updateReport } = useContext(LostFoundContext);
  const lost = kind === "lost";
  const pets = state.pets;
  const areaLabel = lost ? "منطقة الفقدان" : "منطقة العثور";
  const dateLabel = lost ? "تاريخ الفقدان" : "تاريخ العثور";

  const [fromMyPets, setFromMyPets] = useState(false);
  const [petStatus, setPetStatus] = useState("idle");
  const [selectedPetId, setSelectedPetId] = useState(null);
  const [name, setName] = useState(report?.name ?? "");
  const [type, setType] = useState(report?.type ?? "");
  const [description, setDescription] = useState(report?.description ?? "");
  const [picking,setPicking]=useState(false);
  const [area, setArea] = useState(report?.area ?? "");
  const [eventDate, setEventDate] = useState(displayPetBirthDate(report?.eventDate));
  const [phone, setPhone] = useState(typeof report?.phone === "string" ? report.phone : "");
  const [imageUrl, setImageUrl] = useState(report?.imageUrl ?? null);
  const [imagePublicId, setImagePublicId] = useState(report?.imagePublicId ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingLock = useRef(false);

  const needsPet = fromMyPets && !selectedPetId;
  const showPets = fromMyPets && petStatus === "ready";

  async function showMyPets() {
    setFromMyPets(true);
    if (petStatus === "loading" || petStatus === "ready") return;

    setPetStatus("loading");
    const loaded = await getPets();
    setPetStatus(loaded ? "ready" : "error");
  }

  function choosePet(pet) {
    setSelectedPetId(pet.id);
    setName(pet.name);
    setType(pet.species);
    setImageUrl(pet.imageUrl || pet.image || null);
    setImagePublicId(pet.imagePublicId || null);
  }

  function enterManually() {
    setFromMyPets(false);
    if (selectedPetId) {
      setSelectedPetId(null);
      setName("");
      setType("");
    }
  }

  async function saveReport() {
    if (savingLock.current || needsPet) return;
    savingLock.current = true;
    setSaving(true);
    setError("");
    const form = { kind, name, type, description, area, eventDate, phone, imageUrl, imagePublicId };
    try {
      prepareReport(form);
      const image = await resolveImageForSave(imageUrl, imagePublicId);
      const submitted = { ...form, ...image };
      if (report) {
        await updateReport(report.id, submitted);
      } else {
        await createReport(submitted);
      }
      onSaved();
    } catch (err) {
      if (err instanceof Error && !("code" in err)) {
        setError(err.message);
      } else {
        setError("تعذّر حفظ الإعلان. تحقق من الاتصال والصلاحيات.");
      }
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  const saveLabel = report ? "حفظ التعديلات" : "نشر الإعلان";
  return (
    <View style={styles.stack}>
      <View style={styles.stack}>
        <View style={picker.options}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: fromMyPets }}
            style={[styles.tab, picker.option, fromMyPets && picker.active]} onPress={showMyPets}>
            <Copy bold style={[picker.label, fromMyPets && styles.white]}>اختيار من حيواناتي</Copy>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: !fromMyPets }}
            style={[styles.tab, picker.option, !fromMyPets && picker.active]} onPress={enterManually}>
            <Copy bold style={[picker.label, !fromMyPets && styles.white]}>إدخال بيانات حيوان آخر</Copy>
          </Pressable>
        </View>
        {fromMyPets && petStatus === "loading" && <Copy bold={false} style={styles.muted}>جارٍ تحميل حيواناتك…</Copy>}
        {fromMyPets && petStatus === "error" && (
          <Copy bold={false} style={styles.error}>تعذّر تحميل حيواناتك. اضغط على «اختيار من حيواناتي» للمحاولة مجددًا أو أدخل البيانات يدويًا.</Copy>
        )}
        {showPets && pets.length === 0 && (
          <Copy bold={false} style={styles.muted}>لا توجد حيوانات مسجّلة لديك. اختر «إدخال بيانات حيوان آخر» لإضافة البيانات يدويًا.</Copy>
        )}
        {showPets && pets.map(pet => {
          const selected = selectedPetId === pet.id;
          return (
            <Pressable key={pet.id} accessibilityRole="button" accessibilityState={{ selected }}
              style={[styles.card, surface.card, styles.row, selected && picker.selected]} onPress={() => choosePet(pet)}>
              <View style={styles.fill}>
                <Copy bold>الاسم: {pet.name}</Copy>
                <Copy bold={false} style={styles.muted}>النوع: {pet.species}</Copy>
              </View>
              <View style={[picker.radio, selected && picker.checked]} />
            </Pressable>
          );
        })}
      </View>
      {!needsPet && (
        <>
          {lost && <FormInput label="اسم الحيوان" value={name} onChangeText={setName} editable={!selectedPetId} maxLength={60} />}
          <FormInput label="نوع الحيوان" value={type} onChangeText={setType} editable={!fromMyPets}
            maxLength={60} placeholder="مثل قط أو كلب أو أرنب" />
        </>
      )}
      {!needsPet && <ImagePickerField value={imageUrl} onChange={value => {
        setImageUrl(value);
        if (!value) setImagePublicId(null);
      }} disabled={saving} aspectRatio={1.6} />}
      <FormInput label="الوصف" multiline value={description} onChangeText={setDescription}
        maxLength={600} placeholder="اللون والعلامات المميزة وأي تفاصيل مفيدة" />
      {Platform.OS!=="web" && <Pressable accessibilityRole="button" onPress={()=>setPicking(true)} style={{minHeight:44,justifyContent:"center"}}>
        <Copy bold>اختيار المنطقة على الخريطة</Copy>
      </Pressable>}
      {picking && <Modal visible animationType="slide" onRequestClose={()=>setPicking(false)}>
        <LocationPickerScreen title={areaLabel} markerTitle={areaLabel} hint="اختر المنطقة فقط. لن تُنشر النقطة الدقيقة."
          onClose={()=>setPicking(false)} onConfirm={(_,address)=>{
            const label=[...new Set([address?.district,address?.city,address?.region].filter(v=>v && /[ء-يa-z]/i.test(v)))].join("، ");
            if(label) setArea(label.slice(0,100));
            else setError("تعذّر تحديد اسم المنطقة. أدخله يدوياً.");
            setPicking(false);
          }}/>
      </Modal>}
      <FormInput label={areaLabel} value={area} onChangeText={setArea} maxLength={100} />
      <FormInput label={dateLabel} value={eventDate} onChangeText={setEventDate}
        placeholder="DD-MM-YYYY" maxLength={10} />
      <FormInput label="رقم الواتساب" value={phone} onChangeText={setPhone}
        keyboardType="phone-pad" placeholder="07XXXXXXXX" maxLength={30} />
      <Copy bold={false} style={styles.muted}>سيظهر رقمك للمستخدمين المسجّلين أثناء نشاط الإعلان.</Copy>
      {error ? <Copy bold={false} style={styles.error}>{error}</Copy> : null}
      <Button label={saving ? "جارٍ الحفظ…" : saveLabel}
        onPress={saveReport} disabled={saving || needsPet} />
    </View>
  );
}

const picker = StyleSheet.create({
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  option: { flexGrow: 1, alignItems: "center", backgroundColor: "#FFFCF8AB" },
  active: { backgroundColor: colors.green, borderColor: colors.green },
  label: { textAlign: "center", fontSize: 14 },
  selected: { backgroundColor: colors.sageTint, borderColor: colors.green },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: colors.line },
  checked: { borderWidth: 5, borderColor: colors.green, backgroundColor: "#FFFCF8AB" },
});
