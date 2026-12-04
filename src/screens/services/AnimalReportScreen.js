import React from "react";
import ServicePage from "../../components/ServicePage";

const service = {
  title: "بلاغ عن كائن ضال أو خطير",
  tipTitle: "نصيحة سريعة للأمان",
  tip: "تأكد من سلامتك أولاً. لا تقترب من الكائنات الغريبة أو العدوانية.",
  kind: "report",
};

export default function AnimalReportScreen({ navigation }) {
  return <ServicePage navigation={navigation} service={service} />;
}
