import useReturnAfterSave from "../../shared/hooks/useReturnAfterSave";
import { styles } from "../../shared/theme/rifqTheme";
import { useMemo, useState } from "react";
import { Alert, Modal } from "react-native";
import { doc } from "firebase/firestore";
import { auth, db } from "../../config/firebase";
import Copy from "../../shared/components/Copy";
import Button from "../../shared/components/Button";
import ImagePickerField from "../../shared/components/ImagePickerField";
import { resolveImageForSave } from "../../shared/services/cloudinaryImageService";
import VetPage from "../veterinarian/components/VetPage";
import LocationPickerScreen from "../sos/screens/LocationPickerScreen";
import { Options, Submit, useFields, useRecords } from "../rescuer/Controls";
import { Feedback } from "../appointments/components/Controls";
import { Choices } from "../admin/components/AdminUI";
import { categories, saveStore, storeFields } from "./stores";

function confirmRemoval() {
  return new Promise(resolve=>Alert.alert("إخفاء المتجر؟","سيختفي من الدليل العام ويبقى محفوظاً لدى الإدارة.",[
    {text:"تراجع",style:"cancel",onPress:()=>resolve(false)},
    {text:"تأكيد الإخفاء",style:"destructive",onPress:()=>resolve(true)},
  ],{cancelable:false}));
}
function Form({store,close}) {
  // Freeze the starting revision so a concurrent edit cannot be overwritten.
  const [original] = useState(store);
  const {data,change,field} = useFields(original || {categories:[],active:false});
  const [picking,pick] = useState(false);
  async function save() {
    const input = storeFields(data);
    const uid = auth.currentUser.uid;
    if (original?.active && !input.active && !await confirmRemoval()) return;
    const photo = await resolveImageForSave(input.imageUrl,input.imagePublicId);
    await saveStore(db,uid,{...input,...photo},original);
    close();
  }
  return <>
    {field("name","اسم المتجر",100)}
    {field("area","المدينة أو المنطقة",80)}
    <Copy bold style={styles.heading}>موقع المتجر</Copy>
    <Button label={data.location?"تغيير الموقع على الخريطة":"تحديد الموقع على الخريطة"} tone="gold" onPress={()=>pick(true)} />
    {data.location && <Copy style={{writingDirection:"ltr",direction:"ltr",textAlign:"right"}}>{data.location.latitude.toFixed(5)} ، {data.location.longitude.toFixed(5)}</Copy>}
    {field("address","العنوان",250)}
    <Copy bold style={styles.heading}>الفئات</Copy>
    <Options multiple values={categories} value={data.categories} onChange={categories=>change({categories})} />
    <Copy bold style={styles.heading}>معلومات اختيارية</Copy>
    {field("description","الوصف",500,{multiline:true})}
    {field("hours","ساعات العمل",150)}
    {field("phone","الهاتف",25,{keyboardType:"phone-pad"})}
    {field("whatsappNumber","واتساب",25,{keyboardType:"phone-pad"})}
    {field("website","الموقع الإلكتروني",1024,{autoCorrect:false,keyboardType:"url",autoCapitalize:"none",placeholder:"https://"})}
    {field("instagram","رابط إنستغرام",1024,{autoCorrect:false,keyboardType:"url",autoCapitalize:"none",placeholder:"https://instagram.com/"})}
    {field("facebook","رابط فيسبوك",1024,{autoCorrect:false,keyboardType:"url",autoCapitalize:"none",placeholder:"https://facebook.com/"})}
    <ImagePickerField value={data.imageUrl} onChange={imageUrl=>change({imageUrl,imagePublicId:null})}>
      <Copy>إضافة صورة المتجر</Copy>
    </ImagePickerField>
    <Copy bold style={styles.heading}>الظهور في الدليل</Copy>
    <Choices values={{yes:"منشور",no:"غير منشور"}} selected={data.active?"yes":"no"} onChange={v=>change({active:v==="yes"})} />
    <Submit revision={data} label="حفظ المتجر" run={save} />
    {picking && <Modal onRequestClose={()=>pick(false)}>
      <LocationPickerScreen storePicker title="موقع المتجر" markerTitle="المتجر" hint="اختر موقع المتجر على الخريطة."
        initialLocation={data.location} onClose={()=>pick(false)} onConfirm={(location,a)=>{
          const address = a?.formattedAddress || [a?.city,a?.district,a?.street,a?.name].filter(Boolean).join("، ");
          change({location,address:address.slice(0,250)||data.address,area:data.area||a?.district||a?.city||""});
          pick(false);
        }} />
    </Modal>}
  </>;
}

export default function StoreEditor({route,navigation}) {
  const returnAfterSave = useReturnAfterSave(navigation);
  const id = route.params?.id;
  const source = useRecords(useMemo(()=>id?doc(db,"petStores",id):null,[id]));
  return <VetPage title={id?"تعديل المتجر":"إضافة متجر"} onBack={navigation.goBack}>
    <Feedback source={source} empty={id && !source.rows.length && "المتجر غير متاح."} />
    {(!id || !!source.rows.length) && <Form store={source.rows[0]} close={returnAfterSave} />}
  </VetPage>;
}
