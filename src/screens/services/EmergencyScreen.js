import React from "react";
import ServicePage from "../../components/ServicePage";

const service = {
  title: "طلب مساعدة طارئة - SOS",
  tipTitle: "تأكد من سلامتك أولاً",
  tip: "حافظ على مسافة آمنة قبل محاولة مساعدة أي حيوان مصاب.",
  kind: "emergency",
};

export default function EmergencyScreen({ navigation }) {
  return <ServicePage navigation={navigation} service={service} />;
}
