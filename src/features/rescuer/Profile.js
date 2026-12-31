import { useState, useContext } from "react";
import { View } from "react-native";
import useApplication from "../verification/services/useApplication";
import { Context as AuthContext } from "../auth/context/AuthContext";
import { db } from "../../config/firebase";
import Copy from "../../shared/components/Copy";
import { styles } from "../../shared/theme/rifqTheme";
import { Feedback } from "../appointments/components/Controls";
import { Decision } from "../admin/components/AdminUI";
import { formatted } from "../admin/services/moderation";
import VetPage from "../veterinarian/components/VetPage";
import { Options, Submit, useFields } from "./Controls";
import { canEditVerification } from "../verification/utils/verification";
import { editPending } from "../verification/services/editPending";
import { apply, skills } from "./cases";

export function Profile({data:r}) {
  return <View style={styles.card}>
    <Copy bold>{r.fullName}</Copy>
    <Copy selectable style={{direction:"ltr",writingDirection:"ltr",textAlign:"right"}}>{r.phone}</Copy>
    <Copy>سنوات الخبرة · {r.years}</Copy>
    {!!r.organization && <Copy>{r.organization}</Copy>}
    <Copy>التخصصات · {r.specialties.map(k=>skills[k]).join("، ")}</Copy>
    <Copy bold>المعتمد للتدخل · {r.approved.map(k=>skills[k]).join("، ") || "لا يوجد"}</Copy>
    <Copy selectable>مرجع المؤهل · {r.evidence}</Copy>
    <Copy style={styles.muted}>تاريخ الطلب · {formatted(r.submittedAt)}</Copy>
    <Copy style={styles.muted}>آخر تعديل · {formatted(r.updatedAt)}</Copy>
    {!!r.rejectionReason && <Copy style={styles.error}>{r.rejectionReason}</Copy>}
  </View>;
}
export function RescuerReview({request:r,decision,reload}) {
  const [approved,set]=useState([]);
  const actions={pending:["approve","reject"],verified:["revoke"],revoked:["restore"]};
  return <>
    <Profile data={r} />
    {["pending","revoked"].includes(r.status) && <>
      <Copy bold style={styles.heading}>تخصصات التدخل المعتمدة</Copy>
      <Copy>تحقق من المؤهل يدوياً قبل الاعتماد. ترك الخيارات فارغة يوثّق الحساب دون صلاحية للتدخل.</Copy>
      <Options multiple values={Object.fromEntries(r.specialties.map(k=>[k,skills[k]]))} value={approved} onChange={set} />
    </>}
    <Decision key={approved.join()} options={(actions[r.status]||[]).map(action=>({...decision(action),approved}))} reload={reload} />
  </>;
}
function ApplicationForm({request,close}) {
  const {state:{profile}}=useContext(AuthContext);
  const [original]=useState(request);
  const editing=original?.status==="pending";
  const {data,change,field}=useFields(original || {fullName:profile.name,specialties:[]});
  return <>
    {!!original?.rejectionReason && <Copy style={styles.error}>{original.rejectionReason}</Copy>}
    <Copy style={styles.muted}>تراجع الإدارة أحدث بيانات طلبك قبل الاعتماد.</Copy>
    {field("fullName","الاسم الكامل",100)}
    {field("phone","رقم واتساب للمهمات",25,{keyboardType:"phone-pad"})}
    {field("years","سنوات الخبرة",2,{keyboardType:"number-pad"})}
    <Copy bold style={styles.heading}>تخصصات التعامل مع الحيوانات</Copy>
    <Options multiple values={skills} value={data.specialties} onChange={specialties=>change({specialties})} />
    {field("organization","الجمعية أو المؤسسة (اختياري)",120)}
    <Copy style={styles.muted}>اكتب اسم المؤهل والجهة المصدرة أو رقم المرجع فقط. لا ترفق مستندات أو روابط خاصة.</Copy>
    {field("evidence","مرجع المؤهل المهني",250,{multiline:true})}
    <Submit label={editing?"حفظ التعديلات":"إرسال للمراجعة"} run={async()=>{
      if(editing) await editPending(db,profile.uid,original,data);
      else await apply(db,profile.uid,data);
      close();
    }} />
  </>;
}
export function Application({navigation}) {
  const {state:{profile}}=useContext(AuthContext);
  const source=useApplication(profile.uid);
  const request=source.rows[0];
  return <VetPage title="الملف المهني" onBack={navigation.goBack}>
    <Feedback source={source} />
    {!source.loading && !source.error && (canEditVerification(profile.verificationStatus) &&
      (request ? request.status === profile.verificationStatus : profile.verificationStatus === "unverified")
      ? <ApplicationForm key={request?.status || "new"} request={request} close={navigation.goBack} />
      : request ? <Profile data={request} /> : <Copy>بيانات الطلب غير متاحة. تواصل مع الإدارة.</Copy>)}
  </VetPage>;
}
