import ContactUs from "../../../shared/components/ContactUs";
import LogoutButton, { confirmLogout } from "../../../shared/components/LogoutButton";
import { Counter } from "../../impact/Charts";
import { AdminMetricRows, metricCard, ImpactGroup } from "../components/StatisticsScroll";
import Snapshot from "../../impact/Snapshot";
import { AdminImpact, Filtered } from "../../impact/ImpactPanels";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import ProfilePhoto from "../../veterinarian/components/ProfilePhoto";
import { auth, isPilot } from "../../../config/firebase";
import Copy from "../../../shared/components/Copy";
import SearchField from "../../../shared/components/SearchField";
import Button from "../../../shared/components/Button";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { statusLabels } from "../../verification/utils/verification";
import { flagReasons } from "../../sos/utils/reliability";
import { accountTypes, specialtyLabel } from "../../auth/utils/registration";
import { Page, Row, Results, Choices, useAdminData } from "../components/AdminUI";
import { actions, formatted } from "../services/moderation";
import { dashboard, accounts, reports, requests, history } from "../services/queries";

const stats = [
  ["المستخدمون","Users"],["الأطباء الموثقون","Clinics",{ filter:"verified" }],
  ["طلبات التوثيق","Review"],["شكاوى المنشورات","Reports",{ kind:"communityPosts" }],
  ["شكاوى الإنقاذ","Reports",{ kind:"sos" }],["الحسابات المقيّدة","Users",{ filter:"restricted" }],
];

function PilotBreakdown({ counts }) {
  return <View style={styles.card}>
    <Copy bold>توزيع الحسابات</Copy>
    <Copy>شخصي {counts[6]} · أطباء {counts[7]} · منقذون {counts[8]}</Copy>
    <Copy>التوثيق المهني · مقبول {counts[9]} · قيد المراجعة {counts[2]} · مرفوض {counts[10]}</Copy>
    <Copy style={styles.muted}>الأعداد الحالية لكل الحسابات المسجّلة بملف مستخدم، ولا تتغير باختيار فترة الأثر.</Copy>
  </View>;
}

export function AdminStatistics({ navigation }) {
  if (!isPilot) return <RegularStatistics navigation={navigation} />;
  return <Page title="الإحصائيات" statistics>
    <Snapshot path="impact/admin">{(rows, counts) => counts?.length === 11 ? <>
      <Operational navigation={navigation} data={counts} />
      <PilotBreakdown counts={counts} />
      <ImpactGroup>
        <Copy bold style={styles.title}>أثر رفق في المجتمع</Copy>
        <Filtered rows={rows} />
      </ImpactGroup>
    </> : <Copy style={styles.error}>يجب تشغيل ناشر إحصائيات التجربة</Copy>}</Snapshot>
  </Page>;
}

function RegularStatistics({ navigation }) {
  const source = useAdminData(dashboard, null);
  return <Page title="الإحصائيات" source={source} statistics>
    <Operational navigation={navigation} data={source.data} />
    <AdminImpact refreshing={source.loading} />
  </Page>;
}

function Operational({ navigation, data }) {
  return <>
    <Copy style={styles.muted}>المؤشرات التشغيلية · الطلبات والشكاوى المعلّقة</Copy>
    <AdminMetricRows key={String(Boolean(data))} items={stats} renderCell={([label, route, params], i, p) => (
      <Pressable accessibilityRole="button" style={({ pressed }) => [metricCard, pressed && styles.disabled]}
        onPress={() => navigation.navigate(route, params ? { ...params, reset: Date.now() } : undefined)}>
        <Counter value={data?.[i]} p={p} size={25} />
        <Copy style={[styles.center, { fontSize: 15 }]}>{label}</Copy>
      </Pressable>
    )} />
  </>;
}

export function AdminHome({ navigation }) {
  return <Page title="لوحة الإدارة" headerAction={
    <Pressable accessibilityRole="button" accessibilityLabel="حسابي" onPress={() => navigation.navigate("AdminAccount")}>
      <ProfilePhoto name="مسؤول رفق" uri={auth.currentUser?.photoURL} size={44} />
    </Pressable>
  }>
    <Row icon="shield" title="الإشراف والمخالفات" subtitle="مراجعة شكاوى المنشورات وحالات الإنقاذ" onPress={() => navigation.navigate("Reports")} />
    <Row icon="users" title="إدارة المستخدمين" subtitle="البحث والحسابات المقيّدة" onPress={() => navigation.navigate("Users")} />
    <Row icon="store" title="إدارة المتاجر" onPress={() => navigation.navigate("AdminStores")} />
    <Row icon="clinic" title="إدارة العيادات" subtitle="التوثيق وتوفّر الحجز" onPress={() => navigation.navigate("Clinics")} />
    <Row icon="users" title="إدارة المنقذين" onPress={()=>navigation.navigate("Rescuers")} />
  </Page>;
}

export function AdminAccount({navigation}) {
  return <Page title="حسابي">
    <View style={{ alignItems:"center", gap:3 }}>
      <View style={{ borderWidth:3, borderColor:colors.white, borderRadius:44 }}>
        <ProfilePhoto name="مسؤول رفق" uri={auth.currentUser?.photoURL} size={82} />
      </View>
      <Copy bold style={[styles.center,{fontSize:22,lineHeight:30}]}>{auth.currentUser?.displayName || "مسؤول رفق"}</Copy>
      <Copy selectable style={[styles.center,styles.muted,{writingDirection:"ltr",fontSize:14}]}>{auth.currentUser?.email}</Copy>
      {!!auth.currentUser?.displayName && <Copy>مسؤول رفق</Copy>}
    </View>
    <Row icon="history" title="سجل القرارات" onPress={() => navigation.navigate("History")} />
    <ContactUs admin />
      <LogoutButton onPress={confirmLogout} />
  </Page>;
}

const titles = { Rescuers:"إدارة المنقذين", Users:"إدارة المستخدمين", Clinics:"إدارة العيادات", Review:"طلبات التوثيق",
  Reports:"الشكاوى", History:"سجل القرارات" };
const fetchers = { Rescuers:accounts, Users:accounts, Clinics:accounts, Review:requests, Reports:reports, History:history };
const reviewFilters = { pending:"قيد المراجعة", verified:"مقبولة", rejected:"مرفوضة", revoked:"مسحوبة" };
const filters = {
  Users:{ all:"الكل", active:"نشط", restricted:"مقيّد" },
  Clinics:{ all:"الكل", incomplete:"غير مكتمل",orphan:"طلب مفقود", ...statusLabels, restricted:"مقيّد", disabled:"مخفية بقرار الإدارة", available:"منشور", unavailable:"غير منشور" },
  Rescuers:{all:"الكل",incomplete:"غير مكتمل",orphan:"طلب مفقود",...statusLabels, restricted:"مقيّد",correction:"تخصصات تحتاج مراجعة"},
  Review:reviewFilters, Reports:{ pending:"بانتظار المراجعة", reviewed:"تمت المراجعة" },
};

export function AdminList(props) {
  return <List key={props.route.params?.reset ?? props.route.key} {...props} />;
}

function List({ navigation, route }) {
  const type = route.name;
  const clinics = type === "Clinics";
  const rescuers=type==="Rescuers";
  const searchable = rescuers || clinics || type === "Users";
  const [kind,setKind] = useState(route.params?.kind || "communityPosts");
  const [filter,setFilter] = useState(route.params?.filter || (searchable ? "all" : "pending"));
  const [term,setTerm] = useState("");
  const [search,setSearch] = useState("");
  const [field,setField] = useState("clinic");
  const [cursors,setCursors] = useState([]);
  const id = route.params?.id;
  const params = useMemo(() => ({ kind,filter,rescuers,clinics,field,search,id,cursor:cursors[cursors.length-1] }),
    [kind,filter,rescuers,clinics,field,search,id,cursors]);
  const source = useAdminData(fetchers[type],params);
  function reset(setter,value) { setCursors([]); setter(value); }
  function render(item) {
    if (type === "History") {
      const role=item.specialty==="rescuer"?"المنقذ":item.specialty==="veterinarian"?"الطبيب":"الحساب";
      const label={approve:"تمت الموافقة على توثيق "+role,reject:"تم رفض طلب توثيق "+role,
        restrict:"تم تقييد الحساب",lift:"تم رفع التقييد عن الحساب",revoke:"تم سحب التوثيق"}[item.action] || actions[item.action] || "قرار إداري";
      return <Row key={item.id} title={label} subtitle={"صاحب الحساب أو الجهة · "+item.subjectName+"\nالمسؤول · "+item.adminName}
        note={"نُفّذ · "+formatted(item.at)+(item.reason && item.reason!==actions[item.action]?"\nالسبب · "+item.reason:"")} />;
    }
    if (type === "Reports") {
      const target = item.path.split("/")[1];
      return <Row key={item.path} title={flagReasons[item.reason] || "شكوى أخرى"}
        subtitle={(kind === "sos" ? "حالة الإنقاذ" : "المنشور")}
        note={formatted(item.createdAt)+" · "+reportStatus[item.status]}
        onPress={() => navigation.navigate("ReportDetail",{id:target,kind,reporter:item.id})} />;
    }
    const open = () => navigation.navigate("Member",{ id:item.id, review:type === "Review" });
    if (type === "Review") return <Row key={item.id} title={item.name} subtitle={item.clinic}
      note={formatted(item.updatedAt)} onPress={open} />;
    return <Row key={item.id} title={clinics ? item.clinic?.name || "عيادة بلا اسم" : item.name}
      subtitle={clinics ? "د. "+item.name : specialtyLabel(item.specialty) || accountTypes[item.accountType]}
      note={clinics ? [item.clinicLabel,item.restricted && "مقيّد", item.available ? "منشورة" : item.clinicVisible === false ? "مخفية بناءً على رغبة الطبيب" : "غير منشورة"].filter(Boolean).join(" · ") : [item.incomplete && "غير مكتمل",item.orphan?"طلب مفقود":statusLabels[item.verificationStatus],item.correction && "راجع التخصصات",item.restricted && "مقيّد"].filter(Boolean).join(" · ")} onPress={open} />;
  }
  return <Page title={titles[type]} source={source} back={type !== "Review"}>
    {type === "Reports" && <Choices selected={kind} values={{communityPosts:"المنشورات",sos:"الإنقاذ"}}
      onChange={key => reset(setKind,key)} />}
    {searchable && <>
      {clinics && <Choices selected={field} values={{clinic:"اسم العيادة",name:"اسم الطبيب"}}
        onChange={key => reset(setField,key)} />}
      <View style={styles.row}>
        <View style={styles.fill}><SearchField label="البحث ببداية الاسم" value={term} onChangeText={setTerm}
          onSubmitEditing={() => reset(setSearch,term.trim())} returnKeyType="search" /></View>
        <Button label="بحث" onPress={() => reset(setSearch,term.trim())} />
      </View>
    </>}
    {filters[type] && <Choices values={filters[type]} selected={filter} onChange={key => reset(setFilter,key)} />}
    <Results empty={type === "Reports" ? "لا توجد شكاوى لهذا الاختيار." : undefined} data={source.data} cursors={cursors} setCursors={setCursors} render={render} />
  </Page>;
}

export const reportStatus = { pending:"بانتظار المراجعة", dismissed:"مرفوضة", resolved:"معتمدة" };
