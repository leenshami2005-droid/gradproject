import app from "../../../../app.json";
import {clinicState} from "../../veterinarian/utils/clinic";
import ContactUs from "../../../shared/components/ContactUs";
import {incomplete} from "../../verification/Completion";
import useApplication from "../../verification/services/useApplication";
import { tone, design } from "../../../shared/theme/sage";
import SageScroll from "../../../shared/components/SageScroll";
import LogoutButton from "../../../shared/components/LogoutButton";
import CommunitySettings from "../../community/components/CommunitySettings";
import ProfilePhoto from "../../veterinarian/components/ProfilePhoto";
import LineIcon from "../../../shared/components/LineIcon";
import { Pressable, StyleSheet, View } from "react-native";
import { SignedInTheme, ServiceSurface } from "../../../shared/theme/ServiceTheme";
import { styles, colors } from "../../../shared/theme/rifqTheme";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import SectionAction from "../../veterinarian/components/SectionAction";
import { statusLabels } from "../../verification/utils/verification";

export function Option({ icon, label, onPress }) {
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [styles.row, local.option, pressed && styles.disabled]}>
    <View style={local.icon}><LineIcon name={icon} size={21} color={tone.forest} /></View>
    <View style={local.optionLabel}>
      <Copy>{label}</Copy>
    </View>
    <LineIcon name="more" size={17} color={colors.muted} />
  </Pressable>;
}

export default function AccountView({
  profile, photoURL, draft, setDraft, saving, nameError,
  editName, saveName, role, pawClearance, children, openVerification, confirmLogout,
}) {
  const status = openVerification && (profile.verificationStatus || "unverified");
  const application=useApplication(status?profile.uid:null);
  const orphan=status==="pending" && !application.loading && !application.error && !application.rows.length;
  const missing=status && !application.loading && !application.error && incomplete(profile,application.rows[0]);
  const clinic = profile.specialty === "veterinarian" && !application.loading && !application.error && clinicState(profile,application.rows[0]);
  const tone = {
    verified: { color: colors.green, backgroundColor: colors.sageTint },
    pending: { color: colors.ink, backgroundColor: colors.goldTint },
    revoked: { color: colors.red, backgroundColor: colors.paper },
    rejected: { color: colors.red, backgroundColor: "#f8e9e5" },
    unverified: { color: colors.muted, backgroundColor: colors.paper },
  }[status] || { color: colors.muted, backgroundColor: colors.paper };
  const action = orphan || (missing && ["unverified","verified"].includes(status) && (status!=="verified" || clinic))
    ? "استكمال المعلومات" : status==="unverified"?"توثيق الحساب":status==="pending"?"تعديل طلب التوثيق":
      status==="rejected"?"إعادة تقديم الطلب":"الملف المهني";

  return <SignedInTheme><ServiceSurface edges={["top", "left", "right"]} style={[styles.page, local.page]}>
    <SageScroll automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, local.content, pawClearance && { paddingTop: 24, paddingBottom: 76 }]}>
      {!pawClearance && <Copy bold accessibilityRole="header" style={[styles.title, local.title]}>حسابي</Copy>}
      <View style={local.profile}>
        <View style={local.avatar}>
          <ProfilePhoto uri={photoURL} name={profile.name} size={82} />
        </View>
        <View style={local.nameRow}>
          {draft === null && <View style={local.edit} />}
          <Copy bold style={[styles.center, local.name]}>{profile.name}</Copy>
          {draft === null && <Pressable accessibilityRole="button" accessibilityLabel="تعديل الاسم"
            onPress={editName} style={local.edit}>
            <LineIcon name="edit" size={17} />
          </Pressable>}
        </View>
        <Copy selectable style={[local.caption, local.email]}>{profile.email}</Copy>
        <View style={[styles.row, local.role]}>
          <Copy>{role}</Copy>
          {status && <View style={[local.badge, { backgroundColor: tone.backgroundColor }]}>
            {status === "verified" && (!clinic || clinic.eligible) && <LineIcon name="shield" size={15} />}
            <Copy style={{ color: tone.color, fontSize: 13 }}>{clinic ? clinic.label : (missing?"غير مكتمل · ":"") + statusLabels[status]}</Copy>
          </View>}
        </View>
        {!!profile.clinic?.name && <Copy style={local.caption}>{profile.clinic.name}</Copy>}
        {status === "pending" && !application.loading && !application.error && <Copy style={local.caption}>{orphan?"تفاصيل الطلب غير متاحة. يرجى تقديم طلب جديد.":"طلب التوثيق قيد المراجعة"}</Copy>}
        {clinic && !!clinic.missing.length && <Copy style={local.caption}>البيانات المطلوبة · {clinic.missing.join("، ")}</Copy>}
        {profile.clinicDisabled && <Copy style={styles.error}>تم إيقاف ظهور عيادتك من قبل الإدارة {profile.clinicVisibilityReason}</Copy>}
      </View>
      {draft !== null && <View style={styles.stack}>
        <FormInput label="الاسم" autoComplete="name" maxLength={80} value={draft}
          editable={!saving} onChangeText={setDraft} error={nameError} placeholder="اكتب اسمك" />
        <Copy style={styles.muted}>يظهر اسمك لصاحب البلاغ عند تقديم المساعدة.</Copy>
        <View style={styles.row}>
          <Button style={[styles.fill, { borderRadius: 17 }]} label={saving ? "جارٍ الحفظ…" : "حفظ الاسم"}
            disabled={saving} onPress={saveName} />
          <SectionAction label="إلغاء" style={{ paddingHorizontal: 16 }} disabled={saving} onPress={() => setDraft(null)} />
        </View>
      </View>}
      {!status && children}
      {status && <AccountCard title="إدارة الحساب">
        {children}
        <Option icon="shield" label={action} onPress={openVerification} />
      </AccountCard>}
      <AccountCard title="الإعدادات">
        <CommunitySettings uid={profile.uid} Entry={Option} />
      </AccountCard>
      <ContactUs />
      <LogoutButton onPress={confirmLogout} />
      <View style={local.footer}>
        <Copy style={local.caption}>رفق · منصة رعاية وإنقاذ الحيوانات</Copy>
        <Copy style={local.caption}>الإصدار {app.expo.version} · صنع بكل حب للحيوانات</Copy>
      </View>
    </SageScroll>
  </ServiceSurface></SignedInTheme>;
}

export function AccountCard({ title, children }) {
  return <View style={{ gap: 6 }}>
    <Copy bold>{title}</Copy>
    <View style={local.options}>{children}</View>
  </View>;
}

const local = StyleSheet.create({
  page: { backgroundColor: tone.ivory },
  content: { ...styles.rtl, flexGrow: 1, gap: 16, paddingBottom: 16 },
  title: { alignSelf: "flex-start" },
  profile: { alignItems: "center", gap: 3 },
  avatar: { borderWidth: 3, borderColor: colors.white, borderRadius: 44, boxShadow: design.shadow },
  nameRow: { width: "100%", flexDirection: "row", justifyContent: "center", alignItems: "center" },
  name: { fontSize: 22, lineHeight: 30, flexShrink: 1 },
  edit: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  caption: { fontSize: 13, lineHeight: 20, color: colors.muted, textAlign: "center" },
  email: { writingDirection: "ltr", fontSize: 14 },
  role: { marginVertical: 4, flexWrap: "wrap", justifyContent: "center" },
  badge: { ...styles.row, gap: 4, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 14 },
  options: { ...styles.card, gap: 0, paddingVertical: 2, paddingHorizontal: 16 },
  option: { ...styles.rtl, minHeight: 56, paddingVertical: 12, gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 15, backgroundColor: tone.leafTint, justifyContent: "center", alignItems: "center" },
  optionLabel: { ...styles.fill, alignItems: "flex-start" },
  footer: { marginTop: "auto", paddingTop: 8 },
});
