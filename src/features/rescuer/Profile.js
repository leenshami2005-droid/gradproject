import useReturnAfterSave from "../../shared/hooks/useReturnAfterSave";
import {recoverPending} from "../verification/services/recoverPending";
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
import { apply, skills, completeRescuer } from "./cases";

export function Profile({data:r}) {
  return <View style={styles.card}>
    <Copy bold>{r.fullName}</Copy>
    <Copy selectable style={{direction:"ltr",writingDirection:"ltr",textAlign:"right"}}>{r.phone}</Copy>
    <Copy>سنوات الخبرة · {r.years}</Copy>
    {!!r.organization && <Copy>{r.organization}</Copy>}
    <Copy>التخصصات · {(r.specialties || []).map(k=>skills[k]).join("، ")}</Copy>
    <Copy bold>التخصصات المعتمدة · {(r.approved || []).map(k=>skills[k]).join("، ") || "لا يوجد"}</Copy>
    {!!r.experience && <Copy>الخبرة · {r.experience}</Copy>}
    {!!r.evidence && <Copy selectable>معلومات داعمة · {r.evidence}</Copy>}
    <Copy style={styles.muted}>تاريخ الطلب · {formatted(r.submittedAt)}</Copy>
    <Copy style={styles.muted}>آخر تعديل · {formatted(r.updatedAt)}</Copy>
    {!!r.rejectionReason && <Copy style={styles.error}>{r.rejectionReason}</Copy>}
  </View>;
}
export function RescuerReview({request:r,decision,reload}) {
  const [approved,set]=useState([]);
  const correction=r.status==="verified" && !r.approved?.length;
  const actions={pending:completeRescuer(r)?["approve","reject"]:["reject"],verified:correction?["correct","revoke"]:["revoke"],revoked:["restore"]};
  return <>
    <Profile data={r} />
    {correction && <Copy style={styles.error}>الحساب موثّق دون تخصصات معتمدة. راجع الطلب الأصلي وسنوات الخبرة قبل اختيار التخصصات.</Copy>}
    {r.status==="pending" && !completeRescuer(r) && <Copy style={styles.error}>بيانات الطلب ناقصة. يجب استكمالها قبل الموافقة.</Copy>}
    {(correction || ["pending","revoked"].includes(r.status)) && <>
      <Copy bold style={styles.heading}>تخصصات التدخل المعتمدة</Copy>
      <Copy>راجع الخبرة واختر تخصصاً واحداً على الأقل للموافقة. يقتصر الوصول إلى البلاغات على ما تختاره.</Copy>
      {!approved.length && <Copy style={styles.error}>يرجى اعتماد تخصص واحد على الأقل</Copy>}
      <Options multiple values={Object.fromEntries((r.specialties || []).filter(k=>Object.hasOwn(skills,k)).map(k=>[k,skills[k]]))} value={approved} onChange={set} />
    </>}
    <Decision key={approved.join()} options={(actions[r.status]||[]).filter(a=>approved.length || ["reject","revoke"].includes(a)).map(action=>({...decision(action),approved}))} reload={reload} />
  </>;
}
function ApplicationForm({request,close}) {
  const {state:{profile}}=useContext(AuthContext);
  const [original]=useState(request);
  const recovering=profile.verificationStatus==="pending" && !original;
  const editing=original?.status==="pending";
  const {data,change,field}=useFields(original || {fullName:profile.name,specialties:[]});
  return <>
    {recovering && <Copy style={styles.error}>تفاصيل الطلب السابق غير متاحة. أدخل بياناتك لإرسال طلب جديد.</Copy>}
    {!!original?.rejectionReason && <Copy style={styles.error}>{original.rejectionReason}</Copy>}
    <Copy style={styles.muted}>أدخل الاسم ورقم واتساب وسنوات الخبرة، واختر تخصصاً واحداً على الأقل.</Copy>
    {field("fullName","الاسم الكامل *",100)}
    {field("phone","رقم واتساب للمهمات *",25,{keyboardType:"phone-pad"})}
    {field("years","سنوات الخبرة *",2,{keyboardType:"number-pad"})}
    <Copy bold style={styles.heading}>تخصصات التعامل مع الحيوانات</Copy>
    <Options multiple values={skills} value={data.specialties} onChange={specialties=>change({specialties})} />
    {field("organization","الجمعية أو المؤسسة (اختياري)",120)}
    {field("experience","صف خبرتك في الإنقاذ *",500,{multiline:true})}
    {field("evidence","معلومات داعمة (اختياري)",250,{multiline:true})}
    <Submit label={editing?"حفظ التعديلات":"إرسال للمراجعة"} run={async()=>{
      if(editing) await editPending(db,profile.uid,original,data);
      else if(recovering) await recoverPending(db,profile.uid,"rescuer",data);
      else await apply(db,profile.uid,data);
      close();
    }} />
  </>;
}
export function Application({navigation}) {
  const returnAfterSave = useReturnAfterSave(navigation);
  const {state:{profile}}=useContext(AuthContext);
  const source=useApplication(profile.uid);
  const request=source.rows[0];
  return <VetPage title="الملف المهني" onBack={navigation.goBack}>
    <Feedback source={source} />
    {!source.loading && !source.error && (canEditVerification(profile.verificationStatus) &&
      (request ? request.status === profile.verificationStatus : ["pending","unverified"].includes(profile.verificationStatus))
      ? <ApplicationForm key={request?.status || "new"} request={request} close={returnAfterSave} />
      : request ? <Profile data={request} /> : <Copy>بيانات الطلب غير متاحة. تواصل مع الإدارة.</Copy>)}
  </VetPage>;
}
