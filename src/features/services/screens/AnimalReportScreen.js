import { useState } from "react";
import { Alert, Linking, Modal, View } from "react-native";
import { auth, db } from "../../../config/firebase";
import { styles,colors } from "../../../shared/theme/rifqTheme";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import ImagePickerField from "../../../shared/components/ImagePickerField";
import { resolveImageForSave } from "../../../shared/services/cloudinaryImageService";
import LocationPickerScreen from "../../sos/screens/LocationPickerScreen";
import VetPage from "../../veterinarian/components/VetPage";
import { checkPublishing } from "../../admin/services/checkPublishing";
import { DangerList } from "../../rescuer/Danger";
import { animals, dangerLocation, reportFields, publishDanger } from "../../rescuer/cases";
import { Options, Submit, useFields } from "../../rescuer/Controls";

export default function AnimalReportScreen({navigation}) {
  const [section,setSection]=useState(null);
  if (!section) return <VetPage rightAligned title="الحيوانات الخطرة" onBack={navigation.goBack}>
    <Button label="الإبلاغ عن خطر" onPress={()=>setSection("new")} />
    <Button label="بلاغاتي" tone="gold" onPress={()=>setSection("mine")} />
    <Copy style={styles.error}>عند وجود خطر مباشر، اتصل بالطوارئ فوراً ولا تقترب من الحيوان.</Copy>
  </VetPage>;
  if (section==="mine") return <VetPage key="mine" rightAligned title="بلاغاتي" onBack={()=>setSection(null)}>
    <DangerList mode="owner" />
  </VetPage>;
  return <DangerForm close={()=>setSection(null)} submitted={()=>setSection("mine")} />;
}

function DangerForm({close,submitted}) {
  const [picking,pick]=useState(false);
  const {data,change,field}=useFields({});
  async function submit(){
    const uid=auth.currentUser.uid;
    reportFields(data);
    await checkPublishing();
    const image=await resolveImageForSave(data.image);
    await publishDanger(db,uid,data,image);
    submitted();
    Alert.alert("تم إرسال البلاغ","تابع حالته من بلاغاتي. رفق لا يضمن الاستجابة الفورية.");
  }
  return <VetPage rightAligned title="الإبلاغ عن خطر" onBack={close}>
    <View style={[styles.card,{backgroundColor:colors.goldTint}]}>
      <Copy bold style={styles.error}>سلامتك أولاً</Copy>
      <Copy>لا تقترب من الحيوان أو تحاول الإمساك به.</Copy>
      <Copy>حافظ على مسافة آمنة وأبعد الأطفال والحيوانات الأليفة عن المكان.</Copy>
      <Copy>لا تعرض نفسك للخطر لالتقاط صورة.</Copy>
      <Copy bold>في حال وجود خطر مباشر، تواصل فوراً مع الجهات الرسمية المختصة ولا تنتظر استجابة المنقذ.</Copy>
      <Copy>رفق ليس خدمة طوارئ رسمية ولا يضمن المساعدة الفورية.</Copy>
      <Button label="اتصل بالطوارئ في الأردن · 911" tone="red"
        onPress={()=>Linking.openURL("tel:911").catch(()=>Alert.alert("اتصل بالرقم 911"))} />
    </View>
    <Copy bold>نوع الحيوان</Copy>
    <Options values={animals} value={data.category} onChange={category=>change({category})} />
    <Copy style={styles.muted}>يظهر الوصف والمنطقة للمنقذين المؤهلين. تجنب الأرقام والعنوان الدقيق والبيانات الشخصية.</Copy>
    {field("description","وصف مختصر",250,{multiline:true})}
    <Button label={data.location?"تغيير الموقع المحدد":"تحديد الموقع على الخريطة"} tone="gold" onPress={()=>pick(true)} />
    {data.location && <Copy style={styles.muted}>{data.address || "تم تحديد الموقع على الخريطة دون عنوان"}</Copy>}
    {field("phone","رقم واتساب للتواصل",25,{keyboardType:"phone-pad"})}
    <Copy style={styles.muted}>يُتاح العنوان والموقع ورقمك للمنقذ المكلّف والإدارة فقط. تُرفع الصورة برابط عام، فتجنب أي تفاصيل شخصية.</Copy>
    <ImagePickerField value={data.image} onChange={image=>change({image})}>
      <Copy bold>إضافة صورة اختيارية</Copy>
    </ImagePickerField>
    <Submit label="إرسال البلاغ" run={submit} />
    {picking && <Modal onRequestClose={()=>pick(false)} animationType="slide">
      <LocationPickerScreen title="مكان الحيوان" onClose={()=>pick(false)} onConfirm={(location,a)=>{
        change(dangerLocation(location,a));
        pick(false);
      }} />
    </Modal>}
  </VetPage>;
}
