import { View } from "react-native";
import Copy from "../../shared/components/Copy";
import Button from "../../shared/components/Button";
import { styles } from "../../shared/theme/rifqTheme";
import { clinicState } from "../veterinarian/utils/clinic";
import { completeRescuer } from "../rescuer/cases";
import { statusLabels } from "./utils/verification";

export function incomplete(p, r) {
  if (p.verificationStatus === "pending" && !r) return true;
  return p.specialty === "rescuer"
    ? !completeRescuer(r)
    : !clinicState(p,r).complete;
}
export default function Completion({ profile: p, request: r, navigation }) {
  const status = p.verificationStatus;
  const vet = p.specialty === "veterinarian";
  const missing = incomplete(p, r);
  if (vet && clinicState(p,r).repairHours) return <View style={styles.card}>
    <Copy>حدّد دواماً يتّسع لموعد مدته نصف ساعة.</Copy>
    <Button label="تصحيح ساعات الدوام" onPress={()=>navigation.navigate("ClinicManagement")}/>
  </View>;
  if (status === "verified" && !vet && !r?.approved?.length)
    return (
      <View style={styles.card}>
        <Copy style={styles.error}>
          حسابك موثّق. تواصل مع الإدارة لتصحيح تخصصات الإنقاذ حتى تصلك البلاغات المناسبة.
        </Copy>
      </View>
    );
  if (status === "verified" && (!vet || !missing)) return null;
  if (status === "pending" && !r)
    return (
      <View style={[styles.card, { backgroundColor: "#FCEBE8", borderColor: "#DDA29A", borderWidth: 1 }]}>
        <Copy bold style={styles.error}>
          لم نجد تفاصيل طلب التوثيق. أكمل بياناتك وأرسل طلباً جديداً للمراجعة.
        </Copy>
        <Button
          label="إرسال طلب جديد"
          onPress={() => navigation.navigate(vet ? "Verification" : "Application")}
        />
      </View>
    );
  const warn = missing && status !== "revoked";
  return (
    <View
      style={[styles.card, warn && { backgroundColor: "#FCEBE8", borderColor: "#DDA29A", borderWidth: 1 }]}
    >
      <Copy bold style={warn && styles.error}>
        {warn
          ? status === "verified"
            ? "ملف عيادتك غير مكتمل. استكمل البيانات وأرسلها للمراجعة قبل نشرها."
            : vet
              ? "استكمل معلومات عيادتك لتتمكن من تقديم طلب التوثيق."
              : "استكمل معلوماتك المهنية لتتمكن من تقديم طلب التوثيق."
          : statusLabels[status]}
      </Copy>
      {vet && missing && <Copy style={styles.muted}>{clinicState(p,r).missing.join("، ")}</Copy>}
      {warn && ["pending", "rejected"].includes(status) && <Copy>{statusLabels[status]}</Copy>}
      {!!r?.rejectionReason && <Copy>{r.rejectionReason}</Copy>}
      {status !== "revoked" && (
        <Button
          label={warn ? "استكمال المعلومات" : status === "pending" ? "تعديل الطلب" : "تقديم طلب التوثيق"}
          onPress={() => navigation.navigate(vet ? "Verification" : "Application")}
        />
      )}
    </View>
  );
}
