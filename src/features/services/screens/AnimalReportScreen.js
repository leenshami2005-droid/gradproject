import useReturnAfterSave from "../../../shared/hooks/useReturnAfterSave";
import { Alert, Linking, View } from "react-native";
import { auth, db } from "../../../config/firebase";
import { ArabicLayout } from "../../../shared/theme/AdminLayout";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import { resolveImageForSave } from "../../../shared/services/cloudinaryImageService";
import { ReportPage } from "../../sos/screens/EmergencyScreen";
import SOSForm from "../../sos/components/SOSForm";
import { checkPublishing } from "../../admin/services/checkPublishing";
import { animals, dangerLocation, reportFields, publishDanger } from "../../rescuer/cases";

export default function AnimalReportScreen({ navigation }) {
  const returnAfterSave = useReturnAfterSave(navigation);
  async function submit({ category, description, phone, location, address, uri }) {
    const uid = auth.currentUser.uid;
    const data = { category, description, phone, ...dangerLocation(location, address) };
    reportFields(data);
    await checkPublishing();
    const image = await resolveImageForSave(uri);
    await publishDanger(db, uid, data, image);
    returnAfterSave();
    Alert.alert("تم إرسال البلاغ", "تابع حالته من بلاغاتي. رفق لا يضمن الاستجابة الفورية.");
    return true;
  }
  const instructions = (
    <View style={{ gap: 6 }}>
      <Copy>
        لا تقترب من الحيوان أو تحاول الإمساك به. حافظ على مسافة آمنة وأبعد الأطفال والحيوانات الأليفة عن
        المكان.
      </Copy>
      <Copy>لا تعرض نفسك للخطر لالتقاط صورة.</Copy>
      <Copy bold>في حال وجود خطر مباشر، تواصل فوراً مع الجهات الرسمية المختصة ولا تنتظر استجابة المنقذ.</Copy>
      <Copy>رفق ليس خدمة طوارئ رسمية ولا يضمن المساعدة الفورية.</Copy>
      <Button
        label="اتصل بالطوارئ في الأردن · 911"
        tone="red"
        onPress={() => Linking.openURL("tel:911").catch(() => Alert.alert("اتصل بالرقم 911"))}
      />
    </View>
  );
  return (
    <ArabicLayout.Provider value={true}>
      <ReportPage navigation={navigation} title="الإبلاغ عن حيوان خطر" instructions={instructions}>
        <SOSForm dangerTypes={animals} onSubmit={submit} />
      </ReportPage>
    </ArabicLayout.Provider>
  );
}
