import { useContext, useState } from "react";
import { Image, View } from "react-native";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import VetPage from "../components/VetPage";
import LineIcon from "../../../shared/components/LineIcon";
import SectionAction from "../components/SectionAction";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import ClinicForm from "../components/ClinicForm";
import ClinicLocation from "../components/ClinicLocation";
import { bookingReady, clinicDraft, completeClinic } from "../utils/clinic";

export default function ClinicManagementScreen({ navigation }) {
  const { state: { profile } } = useContext(AuthContext);
  const [editing, setEditing] = useState(false);
  const [broken, setBroken] = useState(null);
  const clinic = clinicDraft(profile.clinic);
  const close = () => setEditing(false);
  return <VetPage key={String(editing)} title={editing ? "تعديل العيادة" : "إدارة العيادة"}
    onBack={editing ? close : navigation.goBack}>
    {editing ? <ClinicForm profile={profile} close={close} /> : <>
      <View style={styles.card}>
        {clinic.imageUrl && clinic.imageUrl !== broken &&
          <Image source={{ uri: clinic.imageUrl }} onError={() => setBroken(clinic.imageUrl)}
            style={{ width: "100%", height: 162, borderRadius: 16, marginBottom: 4 }} />}
        <View style={styles.row}>
          <LineIcon name="clinic" size={24} />
          <Copy bold style={[styles.fill, { fontSize: 22 }]}>{clinic.name}</Copy>
        </View>
        <Copy>{clinic.description || "لم تُضف نبذة عن العيادة بعد."}</Copy>
        <Copy style={[styles.muted, { fontSize: 14 }]}>{profile.clinicDisabled ? "الحجز معطّل بقرار الإدارة." : profile.verificationStatus==="pending"?"افتح نموذج التوثيق لمراجعة بيانات الطلب أو استكمالها.":profile.verificationStatus==="revoked"?"سُحب توثيق الحساب.":bookingReady(profile) ? "بيانات الحجز مكتملة" : profile.verificationStatus==="verified"?"أكمل بيانات العيادة لإتاحة الحجز.":
          "لإتاحة الحجز، يلزم توثيق الحساب وإكمال الدوام والخدمات ورقم الواتساب."}</Copy>
        {profile.verificationStatus!=="revoked" && <SectionAction label={profile.verificationStatus==="verified"?"تعديل بيانات العيادة والترخيص":profile.verificationStatus==="pending"?"فتح طلب التوثيق":"استكمال طلب التوثيق"} onPress={()=>navigation.navigate("Verification")} />}
        {profile.verificationStatus==="verified" && completeClinic(profile.clinic) && <SectionAction label="تعديل الدوام والخدمات والصورة" style={{ alignSelf: "flex-start" }} onPress={() => setEditing(true)} />}
      </View>
      <ClinicLocation clinic={clinic} />
      <View style={styles.card}>
        <Detail label="أيام الدوام" value={clinic.workingDays.join("، ") || "غير محددة"} />
        <Detail label="ساعات الدوام" value={clinic.openingTime ? "من " + clinic.openingTime + " إلى " + clinic.closingTime : "غير محددة"} />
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
