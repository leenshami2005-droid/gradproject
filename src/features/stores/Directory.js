import { useServiceTheme } from "../../shared/theme/ServiceTheme";
import { useContext, useMemo, useState } from "react";
import { Alert, Linking, Platform, View } from "react-native";
import { doc } from "firebase/firestore";
import { db } from "../../config/firebase";
import { LocationContext } from "../../shared/context/LocationContext";
import { colors, styles } from "../../shared/theme/rifqTheme";
import Copy from "../../shared/components/Copy";
import SearchField from "../../shared/components/SearchField";
import Button from "../../shared/components/Button";
import VetPage from "../veterinarian/components/VetPage";
import SectionAction from "../veterinarian/components/SectionAction";
import { Feedback, Strip, Chip, Photo, contact } from "../appointments/components/Controls";
import { distanceLabel } from "../appointments/components/ClinicCard";
import { Choices, Row } from "../admin/components/AdminUI";
import { useRecords } from "../rescuer/Controls";
import { mapUrl } from "../sos/utils/rescueOffers";
import { categories, contacts, directory, filterStores } from "./stores";

function open(url) {
  Linking.openURL(url).catch(()=>Alert.alert("تعذّر فتح الرابط على هذا الجهاز."));
}

function Actions({store,details=false}) {
  const info = contacts(store);
  return <View style={[styles.row,{flexWrap:"wrap",columnGap:18}]}>
    <SectionAction label="الاتجاهات" onPress={()=>open(mapUrl(store.location,Platform.OS==="ios"))} />
    {!!info.whatsappNumber && <SectionAction label="واتساب" onPress={()=>contact(info.whatsappNumber)} />}
    {details && <>
      {!!info.phone && <SectionAction label="اتصال" onPress={()=>open("tel:"+info.phone)} />}
      {!!info.website && <SectionAction label="الموقع الإلكتروني" onPress={()=>open(info.website)} />}
      {!!info.facebook && <SectionAction label="فيسبوك" onPress={()=>open(info.facebook)} />}
      {!!info.instagram && <SectionAction label="إنستغرام" onPress={()=>open(info.instagram)} />}
    </>}
  </View>;
}
const labels = store=>store.categories.map(k=>categories[k]).join(" · ");

function StoreCard({store,admin,navigation}) {
  const surface = useServiceTheme();
  const edit = ()=>navigation.navigate("StoreEditor",{id:store.id});
  if (admin) return <Row icon="store" title={store.name} subtitle={store.area+" · "+labels(store)}
    note={store.active?"منشور":"غير منشور"} onPress={edit} />;
  return <View style={[styles.card, surface.card]}>
    <View style={styles.row}>
      <Photo uri={store.imageUrl} fallback="store" />
      <View style={styles.fill}>
        <Copy bold style={styles.heading}>{store.name}</Copy>
        <Copy style={styles.muted}>{store.area}</Copy>
        {Number.isFinite(store.distance) && <Copy style={{color:colors.green}}>{distanceLabel(store.distance)}</Copy>}
      </View>
    </View>
    <Copy>{labels(store)}</Copy>
    <View style={[styles.row,{justifyContent:"space-between",flexWrap:"wrap"}]}>
      <SectionAction label="التفاصيل" onPress={()=>navigation.navigate("StoreDetails",{id:store.id})} />
      <Actions store={store} />
    </View>
  </View>;
}

export default function Stores({navigation,route}) {
  const admin = route.name==="AdminStores";
  const source = useRecords(useMemo(()=>directory(db,admin),[admin]));
  const {state:{userLocation},getUserLocation} = useContext(LocationContext);
  const [location,setLocation] = useState("idle");
  const [search,setSearch] = useState("");
  const [category,select] = useState("");
  const [status,filter] = useState("all");
  const origin = !admin && location!=="denied" && userLocation;
  const rows = filterStores(source.rows,search,category,origin,status);
  async function locate() {
    setLocation("loading");
    setLocation(await getUserLocation() ? "ready" : "denied");
  }
  return <VetPage title={admin?"إدارة متاجر الحيوانات":"متاجر الحيوانات"} onBack={navigation.goBack}>
    {admin && <>
      <Button label="إضافة متجر" onPress={()=>navigation.navigate("StoreEditor")} />
      <Choices values={{all:"الكل",active:"منشور",inactive:"غير منشور"}} selected={status} onChange={filter} />
    </>}
    <SearchField label="البحث" placeholder="اسم المتجر أو المنطقة أو الفئة" value={search} onChangeText={setSearch} />
    <Strip>{Object.entries({"":"كل الفئات",...categories}).map(([key,label])=>
      <Chip key={key} label={label} selected={category===key} onPress={()=>select(key)} />)}</Strip>
    {!admin && <>
      {origin ? <Copy style={styles.muted}>مرتبة حسب الأقرب إليك</Copy> :
        <SectionAction label={location==="loading"?"جارٍ تحديد الموقع…":"استخدام موقعي للترتيب حسب الأقرب"}
          disabled={location==="loading"} onPress={locate} />}
      {location==="denied" && <Copy style={styles.muted}>تعذّر تحديد موقعك. يمكنك تصفح المتاجر دون عرض المسافة.</Copy>}
    </>}
    <Feedback source={source} empty={!rows.length && (search || category || status!=="all" ?
      "لا توجد نتائج مطابقة." : admin?"لم تُضف متاجر بعد.":"لا توجد متاجر منشورة حالياً.")} />
    {rows.map(store=><StoreCard key={store.id} store={store} admin={admin} navigation={navigation} />)}
  </VetPage>;
}

export function StoreDetails({route,navigation}) {
  const id = route.params.id;
  const source = useRecords(useMemo(()=>doc(db,"petStores",id),[id]));
  const store = source.rows[0];
  return <VetPage title="تفاصيل المتجر" onBack={navigation.goBack}>
    <Feedback source={source} empty={!store && "المتجر غير متاح."} />
    {store?.active && <>
      <Photo uri={store.imageUrl} fallback="store" cover />
      <Copy bold style={styles.title}>{store.name}</Copy>
      <Copy>{store.area} · {store.address}</Copy>
      {!!store.description && <Copy>{store.description}</Copy>}
      <Copy bold style={styles.heading}>المنتجات والخدمات</Copy>
      <Copy>{labels(store)}</Copy>
      {!!store.hours && <Copy>ساعات العمل · {store.hours}</Copy>}
      <Actions store={store} details />
    </>}
  </VetPage>;
}
