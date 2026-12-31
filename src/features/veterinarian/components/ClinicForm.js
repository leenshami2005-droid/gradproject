import { useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, View } from "react-native";
import SectionAction from "./SectionAction";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import ImagePickerField from "../../../shared/components/ImagePickerField";
import { ImageUploadError, resolveImageForSave } from "../../../shared/services/cloudinaryImageService";
import { styles, colors } from "../../../shared/theme/rifqTheme";
import { clinicDraft, days, services, toggle, requiredClinic, validateClinic } from "../utils/clinic";
import { saveClinic } from "../services/clinicService";
import ClinicLocation from "./ClinicLocation";
import TimePicker from "./TimePicker";

const group = [styles.card, styles.stack];

function Choices({ label, options, selected, change }) {
  return (
    <>
      <Copy bold>{label}</Copy>
      <View style={[styles.row, { flexWrap: "wrap", gap: 8 }]}>
        {options.map((item) => {
          const active = selected.includes(item);
          return (
            <Pressable
              key={item}
              onPress={() => change(toggle(selected, item))}
              style={({ pressed }) => [
                styles.tab,
                { maxWidth: "100%", borderRadius: 17, paddingHorizontal: 12 },
                active && { backgroundColor: colors.sageTint, borderColor: colors.green },
                pressed && styles.disabled,
              ]}
            >
              <Copy bold={active} style={active && { color: colors.green }}>
                {active ? "✓ " : ""}
                {item}
              </Copy>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

export default function ClinicForm({ profile, close, onSubmit, submitLabel, validateEvidence }) {
  const [draft, setDraft] = useState(() => clinicDraft(profile.clinic));
  const [custom, setCustom] = useState("");
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);
  const change = (fields) => setDraft((current) => ({ ...current, ...fields }));
  const selected = [...new Set([...draft.services, custom.trim()].filter(Boolean))];

  async function save() {
    if (lock.current) return;
    if (validateEvidence && !validateEvidence()) return Alert.alert("راجع رقمي المزاولة وترخيص العيادة.");
    const { data, error } = validateClinic({ ...draft, services: selected });
    if (error) return Alert.alert("راجع معلومات العيادة", error);
    lock.current = true;
    setSaving(true);
    try {
      requiredClinic(data);
      if (onSubmit) {
        const image = await resolveImageForSave(data.imageUrl, data.imagePublicId);
        change(image);
        await onSubmit({ ...data, ...image });
        return;
      }
      await saveClinic(profile.uid, data);
      close();
      Alert.alert("تم حفظ معلومات العيادة");
    } catch (err) {
      Alert.alert(
        "تعذّر الحفظ",
        err instanceof ImageUploadError || /^[ء-ي]/.test(err.message)
          ? err.message
          : "تحقق من الاتصال ثم حاول مجدداً.",
      );
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return (
    <View style={styles.stack} pointerEvents={saving ? "none" : "auto"}>
      <View style={styles.stack}>
        {onSubmit && (
          <Copy style={styles.muted}>
            أكمل بيانات العيادة وحدّد الخدمات وأيام الدوام وساعاته. الصورة اختيارية.
          </Copy>
        )}
        <Copy bold>صورة العيادة</Copy>
        <ImagePickerField
          value={draft.imageUrl}
          disabled={saving}
          aspectRatio={2.2}
          onChange={(imageUrl) => change({ imageUrl, imagePublicId: null })}
        />
        {onSubmit && (
          <>
            <FormInput
              label="اسم العيادة *"
              value={draft.name}
              maxLength={100}
              onChangeText={(name) => change({ name })}
            />
            <FormInput
              label="نبذة عن العيادة *"
              value={draft.description}
              multiline
              maxLength={500}
              onChangeText={(description) => change({ description })}
            />
            <ClinicLocation clinic={draft} change={change} />
            <FormInput
              label="العنوان *"
              value={draft.address}
              maxLength={250}
              onChangeText={(address) => change({ address })}
            />
          </>
        )}
      </View>
      <View style={group}>
        <Choices
          label="أيام الدوام *"
          options={days}
          selected={draft.workingDays}
          change={(workingDays) => change({ workingDays })}
        />
        <View style={styles.row}>
          <TimePicker
            label="من الساعة"
            value={draft.openingTime}
            change={(openingTime) => change({ openingTime })}
          />
          <TimePicker
            label="إلى الساعة"
            value={draft.closingTime}
            change={(closingTime) => change({ closingTime })}
          />
        </View>
        {!!(draft.openingTime || draft.closingTime) && (
          <SectionAction
            label="مسح ساعات الدوام"
            style={{ alignSelf: "flex-start" }}
            onPress={() => change({ openingTime: null, closingTime: null })}
          />
        )}
      </View>
      <View style={group}>
        <Choices
          label="الخدمات المتوفرة *"
          options={[...new Set([...services, ...draft.services])]}
          selected={draft.services}
          change={(items) => change({ services: items })}
        />
        <FormInput label="إضافة خدمة أخرى" value={custom} maxLength={60} onChangeText={setCustom} />
        <SectionAction
          label="إضافة الخدمة"
          style={{ alignSelf: "flex-start" }}
          disabled={!custom.trim()}
          onPress={() => {
            if (selected.length > 12) return Alert.alert("يمكنك اختيار ١٢ خدمة كحد أقصى.");
            change({ services: selected });
            setCustom("");
          }}
        />
        {onSubmit && (
          <FormInput
            label="رقم واتساب العيادة *"
            value={draft.whatsappNumber}
            keyboardType="phone-pad"
            placeholder="07XXXXXXXX"
            maxLength={30}
            onChangeText={(whatsappNumber) => change({ whatsappNumber })}
          />
        )}
      </View>
      {saving && <ActivityIndicator color={colors.green} />}
      <View style={[styles.row, { gap: 16 }]}>
        <Button
          style={[styles.fill, { borderRadius: 17 }]}
          label={saving ? "جارٍ الحفظ…" : submitLabel || "حفظ التغييرات"}
          disabled={saving}
          onPress={save}
        />
        <SectionAction label="إلغاء" disabled={saving} style={{ paddingHorizontal: 16 }} onPress={close} />
      </View>
    </View>
  );
}
