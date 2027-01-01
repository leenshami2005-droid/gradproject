import Button from "../../../shared/components/Button";
import useReturnAfterSave from "../../../shared/hooks/useReturnAfterSave";
import {clinicState} from "../utils/clinic";
import {recoverPending} from "../../verification/services/recoverPending";
import ClinicForm from "../components/ClinicForm";
import SageScroll from "../../../shared/components/SageScroll";
import { useContext, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { db } from "../../../config/firebase";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { canEditVerification, licenseError } from "../../verification/utils/verification";
import { editPending } from "../../verification/services/editPending";
import useApplication from "../../verification/services/useApplication";
import { Feedback } from "../../appointments/components/Controls";
import { submitVerification } from "../../verification/services/submitVerification";
import Copy from "../../../shared/components/Copy";
import LineIcon from "../../../shared/components/LineIcon";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { ServiceSurface } from "../../../shared/theme/ServiceTheme";
import { adminText, adminLatin, ArabicLayout } from "../../../shared/theme/AdminLayout";

const fields = [
  ["practiceLicenseNumber", "رقم مزاولة المهنة"],
  ["clinicLicenseNumber", "رقم ترخيص العيادة"],
];

function VerificationForm({ sensitiveOnly, profile, uid, request, close }) {
  const [original] = useState(request);
  const recovering=profile.verificationStatus==="pending" && !original;
  const editing = original?.status === "pending";
  const [draft, setDraft] = useState(() => Object.fromEntries(fields.map(([key]) => [key, original?.[key] ?? ""])));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  function validateEvidence() {
    const validation = Object.fromEntries(fields.map(([key]) => [key, licenseError(draft[key])]));
    setErrors(validation);
    return !Object.values(validation).some(Boolean);
  }

  async function submit(clinic) {
    if(lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      if (editing) {
        await editPending(db, uid, original, {...draft,clinic});
        close();
        return;
      }
      if(recovering) await recoverPending(db,uid,"veterinarian",{...draft,clinic});
      else await submitVerification(db, uid, {...draft,clinic});
      close();

    } catch (error) {
      const message = error.message === "unchanged" ? "عدّل بيانات الطلب قبل إرساله."
        : error.message === "ineligible" ? "لا يمكن إرسال طلب آخر في حالة التوثيق الحالية."
        : /^[ء-ي]/.test(error.message) ? error.message
        : "تعذّر إرسال الطلب. تحقق من الاتصال وحاول مجدداً.";
      setErrors({ submit: message });
      lock.current = false;
      setBusy(false);
      throw new Error(message);
    }
  }

  return <>
    <Copy style={local.arabic}>أدخل الرقمين كما في الرخصتين.</Copy>
    {fields.map(([key, label]) =>
      <View key={key} style={styles.rtl}>
        <Copy bold style={local.arabic}>{label}</Copy>
        <TextInput accessibilityLabel={label} value={draft[key]} maxLength={80}
          placeholder={label} placeholderTextColor={colors.muted}
          autoCorrect={false} autoComplete="off" editable={!busy}
          style={[styles.text, styles.input, local.arabic, !!draft[key] && local.number,
            !!errors[key] && local.invalid]}
          onChangeText={value => {
            setDraft(current => ({ ...current, [key]: value }));
            setErrors(current => ({ ...current, [key]: "", submit: "" }));
          }} />
        {!!errors[key] && <Copy style={[local.arabic, styles.error]}>{errors[key]}</Copy>}
      </View>)}
    <Copy style={[local.arabic, styles.muted]}>تُستخدم الأرقام للتحقق فقط، ولا تظهر في ملف العيادة أو للمستخدمين الآخرين.</Copy>
    {!!errors.submit && <Copy accessibilityRole="alert" style={[local.arabic, styles.error]}>{errors.submit}</Copy>}
    {profile.verificationStatus==="verified" && <Copy style={styles.error}>سيعود حسابك للمراجعة ويتوقف ظهور العيادة والحجز وقبول المواعيد وإكمالها حتى الموافقة.</Copy>}
    <ArabicLayout.Provider value><ClinicForm sensitiveOnly={sensitiveOnly} profile={{clinic:profile.verificationStatus==="verified"?profile.clinic:original?.clinic || profile.clinic}}
      close={close} validateEvidence={validateEvidence} onSubmit={submit} submitLabel={editing?"حفظ التعديلات":profile.verificationStatus==="verified"?"إرسال التعديل للمراجعة":"إرسال طلب التوثيق"} /></ArabicLayout.Provider>
  </>;
}

export default function VerificationScreen({ navigation }) {
  const returnAfterSave = useReturnAfterSave(navigation);
  const { state: { profile } } = useContext(AuthContext);
  const status = profile.verificationStatus;
  const source = useApplication(profile.uid);
  const request = source.rows[0];
  const state=clinicState(profile,request);
  const recovering=status==="pending" && !source.loading && !source.error && !request;
  const reason = request?.status === status && request.rejectionReason;
  const [changing,setChanging]=useState(false);
  const approved=status==="verified" && (state.eligible || state.repairHours);
  const editable = canEditVerification(status) || status==="verified";
  return <ServiceSurface style={styles.page}>
    <View style={[styles.header, local.header]}>
      <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={navigation.goBack}
        style={({ pressed }) => [styles.back, local.back, pressed && styles.disabled]}>
        <LineIcon name="back" size={24} color={colors.ink} />
      </Pressable>
      <Copy bold accessibilityRole="header" style={[styles.heading, local.arabic]}>{approved && !changing?"الملف المهني":"توثيق الحساب"}</Copy>
    </View>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <SageScroll keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, local.content]}>
        {!source.loading && !source.error && <View style={local.status}>
          <LineIcon name="shield" color={state.eligible ? colors.green : colors.muted} />
          <Copy bold style={[local.arabic, local.statusLabel]}>{recovering?"تفاصيل الطلب السابق غير متاحة. أدخل بياناتك لإرسال طلب جديد.":state.label}</Copy>
        </View>}
        {!source.loading && !source.error && !!state.missing.length && <Copy style={styles.muted}>البيانات المطلوبة · {state.missing.join("، ")}</Copy>}
        {!!reason && <Copy style={[local.arabic, styles.muted]}>{reason}</Copy>}
        <Feedback source={source} />
        {approved && !changing ? <View style={styles.card}>
          <Copy bold>{profile.name} · طبيب بيطري</Copy>
          <Copy>{profile.clinic.name}</Copy><Copy>{profile.clinic.address}</Copy>
          {fields.map(([key,label])=><View key={key}><Copy>{label}</Copy><Copy selectable style={adminLatin}>{request[key]}</Copy></View>)}
          {state.repairHours ? <Button label="تصحيح ساعات الدوام" onPress={()=>navigation.navigate("ClinicManagement")}/> :
            <Button label="طلب تعديل بيانات الترخيص أو العيادة" onPress={()=>setChanging(true)} />}
        </View> : editable && !source.loading && !source.error && (
          request?.status === status || !request
            ? <VerificationForm sensitiveOnly={approved} profile={profile} key={profile.uid + status + (recovering?"recover":"")} uid={profile.uid} request={request} close={returnAfterSave} />
            : <Copy style={local.arabic}>بيانات الطلب غير متاحة. أعد فتح الصفحة أو تواصل مع الإدارة.</Copy>
        )}
      </SageScroll>
    </KeyboardAvoidingView>
  </ServiceSurface>;
}

const local = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12 },
  back: { backgroundColor: "#FFFCF887", borderRadius: 22, alignItems: "center" },
  content: { ...styles.rtl, paddingHorizontal: 20, gap: 16 },
  status: { ...styles.card, ...styles.row, ...styles.rtl, justifyContent: "flex-start" },
  statusLabel: { flexShrink: 1 },
  // Keep the physical layout separate from the Arabic reading direction.
  arabic: adminText,
  number: adminLatin,
  invalid: { borderColor: colors.red },
});
