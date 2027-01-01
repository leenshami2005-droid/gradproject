import {AdminAssignments} from "../../rescuer/Danger";
import Button from "../../../shared/components/Button";
import {clinicState,visibilityHint} from "../../veterinarian/utils/clinic";
import {permissions,completeRescuer} from "../../rescuer/cases";
import { RescuerReview } from "../../rescuer/Profile";
import { Image, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { styles } from "../../../shared/theme/rifqTheme";
import { accountTypes, specialtyLabel } from "../../auth/utils/registration";
import { statusLabels } from "../../verification/utils/verification";
import ClinicLocation from "../../veterinarian/components/ClinicLocation";
import { flagReasons } from "../../sos/utils/reliability";
import { account, reportDetail } from "../services/queries";
import { activeRestriction, expiration, formatted } from "../services/moderation";
import { Decision, Page, Row, useAdminData } from "../components/AdminUI";
import { reportStatus } from "./AdminLists";

function Clinic({ clinic }) {
  const { latitude,longitude } = clinic.location || {};
  return <View style={styles.stack}>
    <Copy bold style={styles.heading}>{clinic.name}</Copy>
    {!!clinic.imageUrl && <Evidence uri={clinic.imageUrl} />}
    {!!clinic.description && <Copy>{clinic.description}</Copy>}
    {!!clinic.services?.length && <Copy>{clinic.services.join(" · ")}</Copy>}
    {!!clinic.workingDays?.length && <Copy>{clinic.workingDays.join("، ")}</Copy>}
    {!!clinic.openingTime && <Copy>{clinic.openingTime} – {clinic.closingTime}</Copy>}
    {!!clinic.whatsappNumber && <Copy selectable>واتساب · {clinic.whatsappNumber}</Copy>}
    <ClinicLocation clinic={{location:{latitude,longitude},address:clinic.address}} />
  </View>;
}

export function AdminMember({ route }) {
  const source = useAdminData(account,route.params);
  const { id,review } = route.params;
  const { profile:p,request:r,restriction,available } = source.data || {};
  const vet = p?.specialty === "veterinarian";
  const restricted=activeRestriction(restriction);
  const state = vet ? clinicState(p,r,available,restricted) : {};
  const clinic = state.clinic;
  const decision = (action) => ({ action,id,expected:p.updatedAt,submittedAt:r?.submittedAt,requestUpdatedAt:r?.updatedAt });
  return <Page title={review ? "مراجعة التوثيق" : "تفاصيل الحساب"} source={source} back>
    {p && <>
      <View style={styles.card}>
        <Copy bold style={styles.heading}>{p.name}</Copy>
        <Copy>{specialtyLabel(p.specialty) || accountTypes[p.accountType]} · {state.label || statusLabels[p.verificationStatus] || "لا يتطلب توثيقاً"}</Copy>
        <Copy style={styles.muted}>{p.email} · تاريخ التسجيل · {formatted(p.createdAt)}</Copy>
      </View>
      {p.verificationStatus==="pending" && !r && <Copy style={styles.error}>تفاصيل الطلب غير موجودة. يمكن لصاحب الحساب تقديم طلب جديد من الصفحة الرئيسية.</Copy>}
      {vet && clinic && <Clinic clinic={clinic} />}
      {vet && !!state.missing.length && <Copy style={styles.error}>البيانات المطلوبة · {state.missing.join("، ")}</Copy>}
      {p.specialty==="rescuer" && <>
        {!review && <AdminAssignments uid={id} reload={source.reload}/>}
        <Copy>الملف المهني · {completeRescuer(r)?"مكتمل":"غير مكتمل"}</Copy>
        <Copy>البلاغات الخطرة · {restricted?"الحساب مقيّد":permissions(p,r).length?"متاحة ضمن التخصصات المعتمدة":p.verificationStatus==="verified"?"راجع التخصصات لتصحيح صلاحيات المنقذ":"تتطلب التوثيق"}</Copy>
      </>}
      {p.specialty==="rescuer" && r?.specialty==="rescuer" && <RescuerReview key={r.updatedAt?.toMillis?.()} request={r} decision={decision} reload={source.reload} />}
      {vet && r?.specialty==="veterinarian" && <View style={styles.card}>
        <Copy bold>رقم مزاولة المهنة</Copy><Copy selectable>{r.practiceLicenseNumber}</Copy>
        <Copy bold>رقم ترخيص العيادة</Copy><Copy selectable>{r.clinicLicenseNumber}</Copy>
        <Copy style={styles.muted}>تاريخ الطلب · {formatted(r.submittedAt)}</Copy>
        <Copy style={styles.muted}>آخر تعديل · {formatted(r.updatedAt)}</Copy>
        {!!r.rejectionReason && <Copy style={styles.error}>{r.rejectionReason}</Copy>}
      </View>}
      {vet && !r && p.verificationStatus !== "pending" && <Copy style={styles.muted}>لا يوجد طلب توثيق مسجّل.</Copy>}
      {vet && r && !state.paired && <Copy style={styles.error}>حالة الطلب لا تطابق الحساب. يلزم التحقق من السجل.</Copy>}
      {vet && <>
        <Decision options={[
          ...(state.reviewable ? [...(state.complete?[decision("approve")]:[]),decision("reject")] : []),
          ...(p.verificationStatus === "verified" && (!r || state.paired) ? [decision("revoke")] : []),
          ...(state.paired && state.complete && p.verificationStatus === "revoked" ? [decision("restore")] : []),
        ]} reload={source.reload} />
        <View style={styles.card}>
          <Copy bold>دليل العيادات · {state.visible?"منشورة":"غير منشورة"}</Copy>
          <Copy>{p.clinicVisible === false ? "مخفية بناءً على رغبة الطبيب" : state.shown ? "الطبيب يسمح بالظهور" : "تفضيل الطبيب غير مسجّل"}</Copy>
          <Copy>السماح بظهور العيادة · {state.allowed ? "نعم":"لا"}</Copy>
          {!state.allowed && !!p.clinicVisibilityReason && <Copy>{p.clinicVisibilityReason}</Copy>}
          {state.canPublish ? <Decision options={[decision(state.allowed ? "disable" : "enable")]} reload={source.reload} />
            : <>
              <Button disabled tone="muted" label="السماح بظهور العيادة" />
              <Copy style={styles.muted}>{state.eligible ? "يتطلب نشر العيادة مراجعة طلب التوثيق مجدداً." : visibilityHint}</Copy>
            </>}
        </View>
      </>}
      <Copy bold>حالة الحساب · {activeRestriction(restriction) ? "مقيّد" : "متاح"}</Copy>
      {activeRestriction(restriction) && <Copy>{restriction.reason} · {expiration(restriction)}</Copy>}
      <Decision options={[{action:activeRestriction(restriction) ? "lift" : "restrict", id,expected:restriction?.auditId}]}
        reload={source.reload} />
    </>}
  </Page>;
}

function Evidence({ uri }) {
  return <Image source={{uri}} resizeMode="contain" style={{ width:"100%",height:235,borderRadius:20 }} />;
}

export function AdminReport({ route,navigation }) {
  const source = useAdminData(reportDetail,route.params);
  const { kind,id,reporter } = route.params;
  const social = kind === "communityPosts";
  const { report,content,owner,name,archived,evidence } = source.data || {};
  const hidden = social ? !!archived : content?.hidden;
  function action() {
    if (social) return hidden ? "restorePost" : "hidePost";
    return hidden ? "restoreSOS" : "hideSOS";
  }
  return <Page title={social ? "شكوى على منشور" : "شكوى على حالة إنقاذ"} source={source} back>
    {report && <>
      <View style={styles.card}>
        <Copy bold style={styles.heading}>{flagReasons[report.reason] || "شكوى أخرى"}</Copy>
        {!!report.explanation && <Copy>{report.explanation}</Copy>}
        <Copy style={styles.muted}>{reportStatus[report.status]} · {formatted(report.createdAt)}</Copy>
      </View>
      {evidence && (!content || !content.updatedAt.isEqual(evidence.updatedAt)) && <View style={styles.card}>
        <Copy bold>النسخة وقت تقديم الشكوى</Copy>
        <Copy>{evidence.text}</Copy>
        {evidence.images.map((image,i) => <Evidence key={i} uri={image.imageUrl} />)}
        {!content && <Row title={evidence.authorName} subtitle="عرض الحساب والتقييد"
          onPress={() => navigation.navigate("Member",{id:owner})} />}
        {!!content && <Copy style={styles.muted}>عُدّل المنشور بعد تقديم الشكوى. النسخة الحالية أدناه.</Copy>}
      </View>}
      {content ? <>
        <Row title={name || "صاحب المحتوى"} subtitle={formatted(content.createdAt)}
          note={hidden ? "مخفي" : content.status === "deleted" ? "محذوف" : "عرض الحساب والتقييد"}
          onPress={() => navigation.navigate("Member",{id:owner})} />
        <Copy>{social ? content.text : content.description}</Copy>
        {social ? content.images.map((image,i) => <Evidence key={i} uri={image.imageUrl} />)
          : !!content.imageUrl && <Evidence uri={content.imageUrl} />}
        {!social && content.location && <Copy selectable style={styles.muted}>
          الموقع · {content.location.latitude}، {content.location.longitude}
        </Copy>}
        {content.status !== "deleted" && <Decision reload={source.reload} options={[{
          action:action(), id, expected:social ? archived?.auditId || content.updatedAt : content.auditId,
        }]} />}
      </> : <Copy style={styles.muted}>حذف صاحب المنشور المحتوى.</Copy>}
      {report.status === "pending" && <>
        <Copy style={styles.muted}>قرار الشكوى مستقل عن إخفاء المحتوى وتقييد الحساب.</Copy>
        <Decision reload={source.reload} options={["dismiss","resolve"].map(key => ({
          action:key, kind,id,reporter,
        }))} />
      </>}
    </>}
  </Page>;
}
