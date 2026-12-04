import React from "react";
import ServicePage from "../../components/ServicePage";

const service = {
  title: "العيادات والصيدليات",
  tipTitle: "رعاية قريبة",
  tip: "اعثر على خدمات بيطرية لمساندة صحة حيوانك الأليف.",
  kind: "clinics",
};

export default function ClinicsScreen({ navigation }) {
  return <ServicePage navigation={navigation} service={service} />;
}
