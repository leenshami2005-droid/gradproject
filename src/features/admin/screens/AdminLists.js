import LogoutButton from "../../../shared/components/LogoutButton";
import { Counter } from "../../impact/Charts";
import { ImpactGroup, FadeSection } from "../components/StatisticsScroll";
import { AdminImpact } from "../../impact/ImpactPanels";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { signOut } from "firebase/auth";
import { auth } from "../../../config/firebase";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import Button from "../../../shared/components/Button";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { statusLabels } from "../../verification/utils/verification";
import { flagReasons } from "../../sos/utils/reliability";
import { accountTypes, specialtyLabel } from "../../auth/utils/registration";
import { Page, Row, Results, Choices, useAdminData } from "../components/AdminUI";
import { actions, expiration, formatted } from "../services/moderation";
import { dashboard, accounts, reports, requests, history } from "../services/queries";

const stats = [
  ["المستخدمون","Users"],["الأطباء الموثقون","Clinics",{ filter:"verified" }],
  ["طلبات التوثيق","Review"],["شكاوى المنشورات","Reports",{ kind:"communityPosts" }],
  ["شكاوى الإنقاذ","Reports",{ kind:"sos" }],["الحسابات المقيّدة","Users",{ filter:"restricted" }],
];

export function AdminStatistics({ navigation }) {
  const source = useAdminData(dashboard, null);
  return <Page title="الإحصائيات" source={source} statistics>
    <Copy style={styles.muted}>المؤشرات التشغيلية · الطلبات والشكاوى المعلّقة</Copy>
    <ImpactGroup style={[styles.row,{flexWrap:"wrap"}]}>
      {stats.map(([label,route,params],i) => <FadeSection key={route+label+Boolean(source.data)} style={{width:"48%",flexGrow:1}}>{p=><Pressable accessibilityRole="button"
        style={[styles.card,{ flexGrow:1,minHeight:96 }]}
        onPress={() => navigation.navigate(route, params ? { ...params, reset: Date.now() } : undefined)}>
        <Counter value={source.data?.[i]} p={p} size={25}/>
        <Copy style={{ fontSize:15 }}>{label}</Copy>
      </Pressable>}</FadeSection>)}
    </ImpactGroup>
    <AdminImpact refreshing={source.loading} />
  </Page>;
}

export function AdminHome({ navigation }) {
  return <Page title="لوحة الإدارة">
    <Copy bold style={styles.heading}>الإدارة</Copy>
    <Row icon="shield" title="الشكاوى" subtitle="مراجعة شكاوى المنشورات وحالات الإنقاذ" onPress={() => navigation.navigate("Reports")} />
    <Row title="إدارة المستخدمين" subtitle="البحث والحسابات المقيّدة" onPress={() => navigation.navigate("Users")} />
    <Row title="بلاغات الحيوانات الخطرة" onPress={() => navigation.navigate("AdminDanger")} />
    <Row title="إدارة متاجر الحيوانات" onPress={() => navigation.navigate("AdminStores")} />
    <Row title="إدارة العيادات" subtitle="التوثيق وتوفّر الحجز" onPress={() => navigation.navigate("Clinics")} />
    <Row title="سجل القرارات" onPress={() => navigation.navigate("History")} />
    <Row icon="sparkles" title="المساعد الذكي" subtitle="قريباً" onPress={() => navigation.navigate("Assistant")} />
  </Page>;
}

export function AdminAccount({ navigation }) {
  return <Page title="حسابي">
    <Copy bold style={{ color:colors.green }}>مسؤول رفق</Copy>
    <Copy selectable style={{writingDirection:"ltr"}}>{auth.currentUser?.email}</Copy>
    <Row title="سجل القرارات" onPress={() => navigation.navigate("History")} />
    <LogoutButton onPress={() => signOut(auth)} />
  </Page>;
}

const titles = { Users:"إدارة المستخدمين", Clinics:"إدارة العيادات", Review:"طلبات التوثيق",
  Reports:"الشكاوى", History:"سجل القرارات" };
const fetchers = { Users:accounts, Clinics:accounts, Review:requests, Reports:reports, History:history };
const reviewFilters = { pending:"قيد المراجعة", verified:"مقبولة", rejected:"مرفوضة", revoked:"مسحوبة" };
const filters = {
  Users:{ all:"الكل", personal:"شخصي", professional:"مهني", verified:"موثق", restricted:"مقيّد" },
  Clinics:{ all:"الكل", available:"متاحة", unavailable:"غير متاحة", disabled:"معطّلة", ...statusLabels },
  Review:reviewFilters, Reports:{ pending:"بانتظار المراجعة", reviewed:"تمت المراجعة" },
};

export function AdminList(props) {
  return <List key={props.route.params?.reset ?? props.route.key} {...props} />;
}

function List({ navigation, route }) {
  const type = route.name;
  const clinics = type === "Clinics";
  const searchable = clinics || type === "Users";
  const [kind,setKind] = useState(route.params?.kind || "communityPosts");
  const [filter,setFilter] = useState(route.params?.filter || (searchable ? "all" : "pending"));
  const [term,setTerm] = useState("");
  const [search,setSearch] = useState("");
  const [field,setField] = useState("clinic");
  const [cursors,setCursors] = useState([]);
  const id = route.params?.id;
  const params = useMemo(() => ({ kind,filter,clinics,field,search,id,cursor:cursors[cursors.length-1] }),
    [kind,filter,clinics,field,search,id,cursors]);
  const source = useAdminData(fetchers[type],params);
  function reset(setter,value) { setCursors([]); setter(value); }
  function render(item) {
    if (type === "History") return <Row key={item.id} title={actions[item.action]} subtitle={item.action === "restrict" ? item.reason+" · "+expiration(item) : item.reason}
      note={formatted(item.at)+"\nالمسؤول · "+item.adminId+"\nالهدف · "+item.targetId} />;
    if (type === "Reports") {
      const target = item.path.split("/")[1];
      return <Row key={item.path} title={flagReasons[item.reason] || item.reason}
        subtitle={(kind === "sos" ? "حالة الإنقاذ" : "المنشور")+" · "+target}
        note={formatted(item.createdAt)+" · "+reportStatus[item.status]}
        onPress={() => navigation.navigate("ReportDetail",{id:target,kind,reporter:item.id})} />;
    }
    const open = () => navigation.navigate("Member",{ id:item.id, review:type === "Review" });
    if (type === "Review") return <Row key={item.id} title={item.name} subtitle={item.clinic}
      note={formatted(item.updatedAt)} onPress={open} />;
    return <Row key={item.id} title={clinics ? item.clinic.name : item.name}
      subtitle={clinics ? "د. "+item.name : specialtyLabel(item.specialty) || accountTypes[item.accountType]}
      note={[statusLabels[item.verificationStatus],item.restricted && "مقيّد",
        clinics && (item.available ? "متاحة" : "غير متاحة")].filter(Boolean).join(" · ")} onPress={open} />;
  }
  return <Page title={titles[type]} source={source} back={type !== "Review"}>
    {type === "Reports" && <Choices selected={kind} values={{communityPosts:"المنشورات",sos:"الإنقاذ"}}
      onChange={key => reset(setKind,key)} />}
    {searchable && <>
      {clinics && <Choices selected={field} values={{clinic:"اسم العيادة",name:"اسم الطبيب"}}
        onChange={key => reset(setField,key)} />}
      <View style={styles.row}>
        <View style={styles.fill}><FormInput label="البحث ببداية الاسم" value={term} onChangeText={setTerm}
          onSubmitEditing={() => reset(setSearch,term.trim())} returnKeyType="search" /></View>
        <Button label="بحث" onPress={() => reset(setSearch,term.trim())} />
      </View>
    </>}
    {filters[type] && <Choices values={filters[type]} selected={filter} onChange={key => reset(setFilter,key)} />}
    <Results empty={type === "Reports" ? "لا توجد شكاوى لهذا الاختيار." : undefined} data={source.data} cursors={cursors} setCursors={setCursors} render={render} />
  </Page>;
}

export const reportStatus = { pending:"بانتظار المراجعة", dismissed:"مرفوضة", resolved:"معتمدة" };
