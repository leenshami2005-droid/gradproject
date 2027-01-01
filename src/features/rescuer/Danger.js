import {activeRestriction} from "../admin/services/moderation";
import {useClock} from "../appointments/services/useAppointments";
import { useServiceTheme } from "../../shared/theme/ServiceTheme";
import { useContext, useEffect, useMemo, useState } from "react";
import { Alert, Linking, Modal, Platform, Pressable, View } from "react-native";
import { collection, doc, query, where } from "firebase/firestore";
import { auth, db } from "../../config/firebase";
import { tone } from "../../shared/theme/sage";
import { styles, colors } from "../../shared/theme/rifqTheme";
import Copy from "../../shared/components/Copy";
import Button from "../../shared/components/Button";
import { LocationContext } from "../../shared/context/LocationContext";
import { sortByDistance } from "../../shared/utils/locationUtils";
import { checkPublishing } from "../admin/services/checkPublishing";
import { Decision } from "../admin/components/AdminUI";
import { Feedback, Photo, contact } from "../appointments/components/Controls";
import { mapUrl, reportDate } from "../sos/utils/rescueOffers";
import VetPage from "../veterinarian/components/VetPage";
import { Options, Submit, useFields, useRecords } from "./Controls";
import { animals, available, accept, cancel, finish, statuses, outcomes } from "./cases";

const newest = (a,b)=>(b.acceptedAt??b.createdAt)?.toMillis()-(a.acceptedAt??a.createdAt)?.toMillis();
function Summary({report:r}) {
  return <View style={[styles.rtl,{gap:6}]}>
    <View style={[styles.row, { flexWrap: "wrap", justifyContent: "space-between" }]}>
      <Copy bold style={styles.heading}>{animals[r.category]}</Copy>
      <View style={[styles.pill, r.status === "active" && { backgroundColor: tone.warning }]}>
        <Copy bold style={{ color: r.status === "active" ? tone.danger : tone.forest, fontSize: 14 }}>
          {statuses[r.status]}{r.hidden ? " · مخفي" : ""}
        </Copy>
      </View>
    </View>
    <Copy>{r.description}</Copy>
    <Copy style={styles.muted}>{r.area}{Number.isFinite(r.distance)?" · نحو "+r.distance.toFixed(1)+" كم":""}</Copy>
    <Copy style={styles.muted}>تاريخ البلاغ · {reportDate(r.createdAt)}</Copy>
    {r.outcome && <Copy>بحسب المنقذ · {outcomes[r.outcome]}</Copy>}
    {r.cancelledAt && <Copy style={styles.muted}>تاريخ الإلغاء · {reportDate(r.cancelledAt)}</Copy>}
    {r.status==="active" && r.firstAcceptedAt && <Copy>عاد البلاغ للبحث عن منقذ بعد التخلي عن المهمة.</Copy>}
  </View>;
}
function History({job:j,professional=false}) {
  const surface = useServiceTheme();
  return <View style={[styles.card, surface.card,styles.rtl]}>
    <Copy bold style={styles.heading}>{animals[j.category]} · {statuses[j.status]}</Copy>
    {professional && <>
      <Copy>{j.fullName} · خبرة {j.years} سنة</Copy>
      {!!j.organization && <Copy>{j.organization}</Copy>}
    </>}
    <Copy style={styles.muted}>القبول · {reportDate(j.acceptedAt)}</Copy>
    {j.endedAt && <Copy style={styles.muted}>النهاية · {reportDate(j.endedAt)}</Copy>}
    {j.reason && <Copy>سبب التخلي · {j.reason}</Copy>}
    {j.outcome && <Copy>بحسب المنقذ · {outcomes[j.outcome]}</Copy>}
    {!!j.notes && <Copy>{j.notes}</Copy>}
  </View>;
}

function Work({job,close,canResolve}) {
  const [mode,choose]=useState(null);
  const {field,data,change}=useFields({});
  return <>
    <Options values={canResolve?{resolve:"إغلاق الحالة",release:"التخلي عن المهمة"}:{release:"التخلي عن المهمة"}}
      value={mode} onChange={choose} />
    {mode==="resolve" && canResolve && <>
      <Copy bold style={styles.heading}>ما نتيجة الحالة؟</Copy>
      <Options values={outcomes} value={data.outcome} onChange={outcome=>change({outcome})} />
      {field("notes","ملاحظات اختيارية",500,{multiline:true})}
      <Submit label="تأكيد الإغلاق النهائي" run={async()=>{
        await finish(db,job,{outcome:data.outcome,notes:data.notes}); close();
      }} />
    </>}
    {mode==="release" && <>
      {field("reason","سبب التخلي عن المهمة",500,{multiline:true})}
      <Submit tone="red" label="تأكيد التخلي" run={async()=>{
        await finish(db,job,{reason:data.reason||""}); close();
      }} />
    </>}
  </>;
}

function openMap(point) {
  const open = ios => Linking.openURL(mapUrl(point,ios)).catch(()=>Alert.alert("تعذّر فتح الخرائط"));
  if (Platform.OS !== "ios") return open(false);
  Alert.alert("فتح الموقع بالخرائط",undefined,[
    {text:"خرائط Apple",onPress:()=>open(true)},
    {text:"خرائط Google",onPress:()=>open(false)},
    {text:"إلغاء",style:"cancel"},
  ]);
}

function Details({item,mode,close,onAssigned}) {
  const work=mode==="work", admin=mode==="admin", owner=mode==="owner";
  const id=work?item.reportId:item.id;
  const source=useRecords(useMemo(()=>doc(db,"dangerReports",id),[id]));
  const r=source.rows[0];
  const current=work && r?.assignmentId===item.id && r?.status==="in_progress";
  const allowed=!!r && (owner || admin || current);
  const details=useRecords(useMemo(()=>allowed?doc(db,"dangerReports",id,"private","details"):null,[allowed,id]));
  const d=details.rows[0];
  const assignmentId=r?.assignmentId;
  const activeOwner=owner && !r?.hidden && r?.status==="in_progress";
  const history=useRecords(useMemo(()=>admin?query(collection(db,"dangerAssignments"),where("reportId","==",id)):
    activeOwner && assignmentId?doc(db,"dangerAssignments",assignmentId):null,[assignmentId,id,activeOwner,admin]));
  const [confirm,setConfirm]=useState(false);
  const decision=action=>({action,id,assignmentId,expected:r.auditId});
  return <Modal visible animationType="slide" onRequestClose={close}>
    <VetPage title="تفاصيل البلاغ" onBack={close}>
      {source.error && mode==="discover" ? <Copy>لم يعد البلاغ متاحاً أو تغيّرت صلاحياتك. ارجع إلى قائمة البلاغات.</Copy> :
        <Feedback source={source} />}
      {r && (!work || current) && <>
        <Summary report={r} />
        <Feedback source={details} />
        {d && <>
          {d.imageUrl && <Photo cover pet uri={d.imageUrl} />}
          <Copy>{d.address}</Copy>
          {work && <Copy selectable style={styles.center}>{d.phone}</Copy>}
          {!!mapUrl(d,false) && <Button label="فتح الموقع بالخرائط" tone="gold" onPress={()=>openMap(d)} />}
          {!owner && <Button label="التواصل مع المبلّغ" onPress={()=>contact(d.phone)} />}
        </>}
        <Feedback source={history} />
        {[...history.rows].sort(newest).map(j=><View key={j.id} style={styles.stack}>
          <History job={j} professional />
          {admin && <Copy selectable>{j.rescuerId}</Copy>}
          {owner && !r.hidden && j.status==="in_progress" && <Button label="التواصل مع المنقذ" onPress={()=>contact(j.phone)} />}
        </View>)}
        {mode==="discover" && r.status==="active" && <>
          <Copy style={{ padding: 14, borderRadius: 16, backgroundColor: tone.warning, color: tone.danger }}>عند القبول ستظهر بياناتك المهنية ورقم واتساب للمبلّغ. تابع المهمة من حالاتي.</Copy>
          <Submit label="قبول المهمة" run={async()=>{
            await checkPublishing();
            const jobId=await accept(db,auth.currentUser.uid,id);
            onAssigned({id:jobId,reportId:id});
          }} />
        </>}
        {owner && r.status==="active" && (confirm ?
          <Submit tone="red" label="تأكيد إلغاء البلاغ" run={async()=>{await cancel(db,id);close();}} /> :
          <Button tone="gold" label="إلغاء البلاغ" onPress={()=>setConfirm(true)} />)}
        {admin && <>
          <Copy selectable>معرّف المبلّغ · {r.ownerId}</Copy>
          <Decision options={[decision(r.hidden?"restoreDanger":"hideDanger"),
            ...(r.status==="in_progress"?[decision("releaseDanger")]:[])]} reload={close} />
        </>}
      </>}
      {work && !source.loading && <>
        {!current && <Copy>التفاصيل غير متاحة. يمكنك التخلي عن المهمة إذا كانت لا تزال مسندة إليك.</Copy>}
        <Work job={item} close={close} canResolve={current && !!d} />
      </>}
    </VetPage>
  </Modal>;
}

export function Cases({source,initial="in_progress"}) {
  const [selected,open]=useState(null);
  const [status,filter]=useState(initial);
  const rows=source.rows.filter(j=>j.status===status).sort(newest);
  return <>
    <Options value={status} onChange={filter} values={{in_progress:"المسندة",resolved:"المكتملة",released:"المتروكة"}} />
    {status==="resolved" && !!rows.length && <Copy>تم التعامل بأمان مع {rows.filter(j=>j.outcome==="safe").length} من أصل {rows.length} حالات مغلقة</Copy>}
    <Feedback source={source} empty={!rows.length && "لا توجد حالات هنا"} />
    {rows.map(j=>status==="in_progress"?<Pressable key={j.id} onPress={()=>open(j)}>
      <History job={j} /><Copy bold style={{color:colors.green}}>إدارة المهمة ←</Copy>
    </Pressable>:<History key={j.id} job={j} />)}
    {selected && <Details mode="work" item={selected} close={()=>open(null)} />}
  </>;
}

export function DangerList({mode,approved,status}) {
  const surface = useServiceTheme();
  const [selected,open]=useState(null);
  const uid=auth.currentUser.uid;
  const discover=mode==="discover";
  const restriction=useRecords(useMemo(()=>discover?doc(db,"restrictions",uid):null,[discover,uid]));
  const restricted=activeRestriction(restriction.rows[0],useClock());
  const checking=restriction.loading || restriction.error;
  const {state:{userLocation},getUserLocation}=useContext(LocationContext);
  const [located,setLocated]=useState(false);
  useEffect(()=>{
    if(discover) getUserLocation().then(setLocated).catch(()=>setLocated(false));
  },[discover,getUserLocation]);
  const source=useRecords(useMemo(()=>{
    const reports=collection(db,"dangerReports");
    if(discover) return !checking && !restricted && approved?.length?available(db,approved):null;
    return mode==="owner"?query(reports,where("ownerId","==",uid)):reports;
  },[approved,discover,mode,uid,checking,restricted]));
  const rows=sortByDistance([...source.rows].sort(newest).map(r=>({...r,
    location:{latitude:(r.latCell+0.5)/50,longitude:(r.lngCell+0.5)/50}})),discover && located && userLocation);
  if(discover && selected?.reportId) return <Details mode="work" item={selected} close={()=>open(null)}/>;
  if(discover && checking) return <Feedback source={restriction}/>;
  if(discover && restricted) return <Copy style={styles.muted}>الوصول إلى البلاغات متوقف بسبب تقييد الحساب.</Copy>;
  if(discover && !approved?.length) return <Copy style={styles.muted}>{status==="verified"?"حسابك موثّق، لكن تخصصات الإنقاذ لم تُحدّد بعد. تواصل مع الإدارة لتصحيحها.":status==="pending"?"طلب التوثيق قيد المراجعة.":"يرجى توثيق حسابك للوصول إلى البلاغات."}</Copy>;
  return <>
    {discover && <Copy style={styles.muted}>{located?"المسافات تقريبية من موقعك":"المسافة غير متاحة. الترتيب حسب الأحدث."}</Copy>}

    <Feedback source={source} empty={!rows.length && (discover?"لا توجد بلاغات متاحة ضمن تخصصاتك حالياً":"لا توجد بلاغات حالياً")} />
    {rows.map(r=><Pressable key={r.id} style={({ pressed }) => [styles.card, surface.card, pressed && styles.disabled]} accessibilityRole="button" onPress={()=>open(r)}>
      <Summary report={r} />
    </Pressable>)}
    {selected && <Details key={selected.reportId || selected.id} item={selected} mode={selected.reportId?"work":mode} onAssigned={open} close={()=>open(null)} />}
  </>;
}
export function AdminDanger({navigation}) {
  return <VetPage title="بلاغات الحيوانات الخطرة" onBack={navigation.goBack}><DangerList mode="admin" /></VetPage>;
}

function AdminAssignment({job,reload}) {
  const source=useRecords(useMemo(()=>doc(db,"dangerReports",job.reportId),[job.reportId]));
  const r=source.rows[0];
  return <View style={styles.card}>
    <Feedback source={source}/>
    {r?.assignmentId===job.id && r.status==="in_progress" && <>
      <Summary report={r}/>
      <History job={job}/>
      <Decision options={[{action:"releaseDanger",id:r.id,assignmentId:job.id,expected:r.auditId}]} reload={reload}/>
    </>}
  </View>;
}

export function AdminAssignments({uid,reload}) {
  const jobs=useRecords(useMemo(()=>query(collection(db,"dangerAssignments"),where("rescuerId","==",uid)),[uid]));
  const current=jobs.rows.filter(j=>j.status==="in_progress");
  return <>
    <Feedback source={jobs}/>
    {!!current.length && <Copy bold>المهام المسندة حالياً</Copy>}
    {current.map(job=><AdminAssignment key={job.id} job={job} reload={reload}/>)}
  </>;
}
