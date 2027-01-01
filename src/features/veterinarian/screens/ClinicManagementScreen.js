import { doc } from "firebase/firestore";
import { db } from "../../../config/firebase";
import { activeRestriction } from "../../admin/services/moderation";
import { Feedback } from "../../appointments/components/Controls";
import { useClock, useDirectory } from "../../appointments/services/useAppointments";
import { syncClinic } from "../../appointments/services/directory";
import {minutes,timeLabel} from "../../appointments/utils/schedule";
import { useRecords } from "../../rescuer/Controls";
import useApplication from "../../verification/services/useApplication";
import { useContext, useMemo, useState } from "react";
import { Image, View, Switch } from "react-native";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import VetPage from "../components/VetPage";
import LineIcon from "../../../shared/components/LineIcon";
import SectionAction from "../components/SectionAction";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import ClinicForm from "../components/ClinicForm";
import ClinicLocation from "../components/ClinicLocation";
import { clinicState, clinicDraft, visibilityHint } from "../utils/clinic";

export default function ClinicManagementScreen({ navigation }) {
  const { state: { profile } } = useContext(AuthContext);
  const [saving,save]=useState(false);
  const [error,fail]=useState(false);
  const [editing, setEditing] = useState(false);
  const [broken, setBroken] = useState(null);
  const application = useApplication(profile.uid);
  const directory = useDirectory(profile.uid);
  const restriction = useRecords(useMemo(() => doc(db,"restrictions",profile.uid),[profile.uid]));
  const restricted = activeRestriction(restriction.rows[0],useClock());
  const pending = [application, directory, restriction].find(source => source.loading || source.error);
  const state = clinicState(profile,application.rows[0],!!directory.rows.length,restricted);
  const clinic = clinicDraft(state.clinic);
  const close = () => setEditing(false);
  return <VetPage key={String(editing)} title={editing ? "تعديل العيادة" : "إدارة العيادة"}
    onBack={editing ? close : navigation.goBack}>
    {editing ? <ClinicForm profile={profile} close={close} /> : pending ? <Feedback source={pending} /> : <>
      <View style={styles.card}>
        {clinic.imageUrl && clinic.imageUrl !== broken &&
          <Image source={{ uri: clinic.imageUrl }} onError={() => setBroken(clinic.imageUrl)}
            style={{ width: "100%", height: 162, borderRadius: 16, marginBottom: 4 }} />}
        <View style={styles.row}>
          <LineIcon name="clinic" size={24} />
          <Copy bold style={[styles.fill, { fontSize: 22 }]}>{clinic.name}</Copy>
        </View>
        <Copy>{clinic.description || "لم تُضف نبذة عن العيادة بعد."}</Copy>
        <Copy bold>{state.label}</Copy>
        {!!state.missing.length && <Copy style={styles.muted}>البيانات المطلوبة · {state.missing.join("، ")}</Copy>}
        {!state.paired && profile.verificationStatus === "pending" && <Copy>تفاصيل الطلب غير متاحة. راجع نموذج التوثيق.</Copy>}
        <Copy style={styles.muted}>دليل العيادات · {state.visible ? "منشورة" : "غير منشورة"}</Copy>
        {restricted && <Copy style={styles.error}>الحساب مقيّد</Copy>}
        {!state.allowed && <Copy style={styles.error}>تم إيقاف ظهور عيادتك من قبل الإدارة {profile.clinicVisibilityReason}</Copy>}
        <Copy>سماح الإدارة بالظهور · {state.allowed?"نعم":"لا"}</Copy>
        <View style={styles.row}>
          <Copy style={styles.fill}>أرغب في ظهور عيادتي في الدليل</Copy>
          <Switch accessibilityLabel="تفضيل ظهور العيادة" value={state.shown} disabled={!state.canPublish || saving}
            style={!state.canPublish && {opacity:0.4}} trackColor={{true:state.canPublish?colors.green:colors.muted}}
            onValueChange={async clinicVisible=>{
              save(true);fail(false);
              try {await syncClinic(db,profile.uid,{clinicVisible});} catch {fail(true);} finally {save(false);}
            }} />
        </View>
        {error && <Copy style={styles.error}>تعذّر حفظ التفضيل. حاول مجدداً.</Copy>}
        {(!state.allowed || restricted) && <Copy>يُحفظ تفضيلك، ولن تظهر العيادة قبل رفع المنع أو التقييد.</Copy>}
        {!state.canPublish && <Copy style={styles.muted}>{state.eligible?"يتطلب نشر العيادة مراجعة طلب التوثيق مجدداً.":visibilityHint}</Copy>}
        {profile.verificationStatus!=="revoked" && <SectionAction label={profile.verificationStatus==="verified"?"الملف المهني والترخيص":profile.verificationStatus==="pending"?"فتح طلب التوثيق":"استكمال طلب التوثيق"} onPress={()=>navigation.navigate("Verification")} />}
        {(state.eligible || state.repairHours) && <SectionAction label="تعديل معلومات العيادة والدوام" style={{ alignSelf: "flex-start" }} onPress={() => setEditing(true)} />}
      </View>
      <ClinicLocation clinic={clinic} />
      <View style={styles.card}>
        <Detail label="أيام الدوام" value={clinic.workingDays.join("، ") || "غير محددة"} />
        <Detail label="ساعات الدوام" value={clinic.openingTime && clinic.closingTime ? "من " + timeLabel(minutes(clinic.openingTime)) + " إلى " + timeLabel(minutes(clinic.closingTime)) : "غير محددة"} />
        <Detail label="الخدمات المتوفرة" value={clinic.services.join("، ") || "لم تُضف خدمات بعد"} />
        <Detail label="رقم الواتساب" value={clinic.whatsappNumber || "غير محدد"} phone={!!clinic.whatsappNumber} />
      </View>
    </>}
  </VetPage>;
}

function Detail({ label, value, phone }) {
  return <View style={{ flexDirection: "row", gap: 12, paddingVertical: 12, borderTopWidth: 1, borderColor: colors.line }}>
    <Copy bold style={{ width: "40%" }}>{label}</Copy>
    <Copy selectable={phone} style={[styles.fill, styles.muted, phone && { direction: "ltr", writingDirection: "ltr", textAlign: "right" }]}>{value}</Copy>
  </View>;
}
